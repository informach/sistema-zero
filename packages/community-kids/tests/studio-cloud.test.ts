/**
 * O adaptador do ESTÚDIO: `attach` liga o espelho do pacote à fila (subida relê o
 * projeto inteiro, nome cortado no teto, marca só no commit; apagar grava lápide);
 * `pullMissing` desce com id conferido e SUBSTITUINDO, cria a cópia "(deste computador)"
 * só depois de a descida validar, e sobe o que só existe aqui.
 */
import { describe, expect, spyOn, test } from 'bun:test'
import { studioContentFingerprint } from '@sistemazero/core/creations'
import { StudioProjectDocumentSchema } from '@sistemazero/core/studio/project-document'
import { documentFixture } from '../../studio/src/state/fixtures/projectDocuments'
import {
  type CloudCreationSummary,
  CloudListTimeoutError,
  type CreationsCloud,
  canonicalJson,
  type RemovedListener,
  type SnapshotProducer,
  type StaleListener,
  sha256Hex,
  type UploadedListener,
} from '../src/lib/creations-cloud'
import { createMemorySyncedMarks } from '../src/lib/creations-sync'
import {
  buildStudioCloudSnapshot,
  createStudioCloudSync,
  guardStudioUpload,
  isStudioPartsManifest,
  resolveStudioCloudDocument,
  type StudioCloudModule,
  type StudioProjectLike,
} from '../src/lib/studio-cloud'

type Mirror = {
  onChanged(id: string): void
  onDeleted(id: string): void
  onThumbChanged?(id: string): void
} | null

/** Um `@sistemazero/studio` de mentira: projetos em memória + o espelho registrado. */
function fakeStudio(initial: StudioProjectLike[] = []) {
  const projects = new Map(initial.map((p) => [p.id, p]))
  let mirror: Mirror = null
  const restored: Array<{ id: string; expectedId?: string }> = []
  /** A miniatura que cada restauro recebeu (`null` = a nuvem não tinha). */
  const restoredThumbs: Array<string | null> = []
  const imported: string[] = []
  const openIds = new Set<string>()
  /** As capas dos cards deste aparelho, por projeto. */
  const thumbs = new Map<string, string>()
  const namespaces = {
    load: [] as Array<string | undefined>,
    assets: [] as Array<string | undefined>,
    listLight: [] as Array<string | undefined>,
    restore: [] as Array<string | undefined>,
    import: [] as Array<string | undefined>,
    list: [] as Array<string | undefined>,
  }
  const studio: StudioCloudModule = {
    setStudioCloudMirror: (m) => {
      mirror = m
    },
    loadProjectSnapshotForCloud: async (id, opts) => {
      namespaces.load.push(opts?.namespace)
      return projects.get(id) ?? null
    },
    loadProjectAssetsSnapshotForCloud: async (id, opts) => {
      namespaces.assets.push(opts?.namespace)
      return projects.get(id)?.assets ?? []
    },
    listProjectSummariesLightForCloud: async (opts) => {
      namespaces.listLight.push(opts?.namespace)
      return [...projects.values()].map((p) => ({ id: p.id, name: p.name, updatedAt: p.updatedAt }))
    },
    loadProjectSummaryForCloud: async (id) => {
      const p = projects.get(id)
      return p ? { id: p.id, name: p.name, updatedAt: p.updatedAt } : null
    },
    isProjectOpenAnywhere: (id) => openIds.has(id),
    validateCloudProjectSnapshot: async (raw, opts) => {
      const project = raw as StudioProjectLike & { rejectMe?: boolean }
      if (!project || typeof project !== 'object') throw new Error('Snapshot inválido')
      if (opts?.expectedId && project.id !== opts.expectedId) {
        throw new Error('Snapshot inválido: o id do projeto não é o esperado.')
      }
      // Um snapshot que o saneamento ESTRITO recusaria (bloco desconhecido nesta versão).
      if (project.rejectMe) throw new Error('Snapshot recusado: bloco desconhecido.')
      return { project, warnings: [] }
    },
    restoreProjectFromCloud: async (raw, opts) => {
      namespaces.restore.push(opts?.namespace)
      const project = raw as StudioProjectLike
      if (opts?.expectedId && project.id !== opts.expectedId) {
        throw new Error('Snapshot inválido: o id do projeto não é o esperado.')
      }
      projects.set(project.id, project)
      restored.push({ id: project.id, expectedId: opts?.expectedId })
      restoredThumbs.push(opts?.thumb ?? null)
      // Como o pacote: com `thumb` a capa é a que veio; sem, a antiga é apagada (`replace`).
      if (opts?.thumb) thumbs.set(project.id, opts.thumb)
      else thumbs.delete(project.id)
      return { project, warnings: [] }
    },
    loadProjectThumbForCloud: async (id) => thumbs.get(id) ?? null,
    adoptCloudProjectThumbs: async (items) => {
      let adopted = 0
      for (const item of items) {
        if (!projects.has(item.id) || thumbs.has(item.id)) continue
        thumbs.set(item.id, item.thumb)
        adopted += 1
      }
      return adopted
    },
    importProjectSnapshot: async (raw, opts) => {
      namespaces.import.push(opts?.namespace)
      const source = raw as StudioProjectLike
      const project = { ...source, id: `${source.id}-copia`, name: opts?.name ?? source.name }
      projects.set(project.id, project)
      imported.push(project.name)
      // Como o pacote: a miniatura passada nasce junto com o projeto novo.
      if (opts?.thumb) thumbs.set(project.id, opts.thumb)
      // Como o pacote de verdade: imports provisórios ficam silenciosos até o commit.
      if (!opts?.silent) mirror?.onChanged(project.id)
      return { project, warnings: [] }
    },
    discardImportedProjectSnapshot: async (id) => {
      projects.delete(id)
    },
    createLocalPersistenceAdapter: (opts) => ({
      list: async () => {
        namespaces.list.push(opts?.namespace)
        return [...projects.values()].map((p) => ({
          id: p.id,
          name: p.name,
          updatedAt: p.updatedAt,
        }))
      },
    }),
  }
  return {
    studio,
    projects,
    restored,
    restoredThumbs,
    imported,
    namespaces,
    openIds,
    thumbs,
    mirror: () => mirror,
  }
}

function fakeCloud(
  remote: Map<string, { summary: CloudCreationSummary; json: string; parts?: Map<string, string> }>,
) {
  const uploads = new Map<
    string,
    { produce: SnapshotProducer; onUploaded?: UploadedListener; onStale?: StaleListener }
  >()
  const removed: Array<{
    itemId: string
    baseRevision: number
    onRemoved?: RemovedListener
    onStale?: StaleListener
  }> = []
  /** Partes baixadas (hash) por item — para provar o que NÃO desceu de novo. */
  const fetchedParts: string[] = []
  const cloud: CreationsCloud = {
    tool: 'studio',
    supported: true,
    list: async () => [...remote.values()].map((r) => r.summary),
    upload: async () => ({ revision: 1 }),
    // O rascunho da aula consulta sem baixar; estas filas não usam.
    peek: async () => null,
    download: async (itemId) => {
      const r = remote.get(itemId)
      return r
        ? {
            json: r.json,
            summary: r.summary,
            parts: [...(r.parts?.keys() ?? [])].map((hash) => ({ hash, bytes: 1 })),
            fetchPart: async (hash) => {
              const text = r.parts?.get(hash)
              if (text === undefined) throw new Error('sem a parte')
              fetchedParts.push(hash)
              return text
            },
          }
        : null
    },
    remove: async () => ({ revision: 1 }),
    enqueueUpload: (itemId, produce, onUploaded, onStale) => {
      uploads.set(itemId, { produce, onUploaded, onStale })
    },
    enqueueRemove: (itemId, baseRevision, onRemoved, onStale) => {
      removed.push({ itemId, baseRevision, onRemoved, onStale })
    },
    flush: async () => {},
    confirm: async () => {
      throw new Error('A galeria livre não confirma avanços de aula')
    },
    getState: () => ({ status: 'idle', pending: 0, lastSavedAt: null, lastError: null }),
    subscribe: () => () => {},
    getItemState: () => ({ status: 'idle', lastError: null, code: null }),
    subscribeItems: () => () => {},
    dispose: () => {},
  }
  return { cloud, uploads, removed, fetchedParts }
}

/** Um projeto "na nuvem" em PARTES: manifesto + mapa hash → JSON canônico do asset. */
async function remotePartsOf(project: StudioProjectLike) {
  const built = await buildStudioCloudSnapshot(project)
  const parts = new Map<string, string>()
  for (const part of built.parts ?? []) parts.set(part.hash, await part.text())
  return { json: built.json, summary: summaryOf(project), parts }
}

const asset = (id: string, dataUrl: string) => ({ id, name: id, kind: 'image', dataUrl })

describe('version 3 document transport uses the existing cloud parts format', () => {
  for (const language of ['javascript', 'python'] as const)
    for (const kind of ['classic', 'pro'] as const)
      test(`${language}/${kind}: source, environment and assets survive upload/download and JSON export`, async () => {
        const project = documentFixture(language, kind)
        const fingerprint = await studioContentFingerprint(project)
        const remote = await remotePartsOf(project)
        const { cloud, fetchedParts } = fakeCloud(new Map([[project.id, remote]]))
        const download = await cloud.download(project.id)
        if (!download) throw new Error('Fixture missing')
        const raw = await resolveStudioCloudDocument(download, [])
        expect(StudioProjectDocumentSchema.parse(raw)).toEqual(project)
        expect(await studioContentFingerprint(raw)).toBe(fingerprint)
        expect(fetchedParts).toEqual([...remote.parts.keys()])
        expect(StudioProjectDocumentSchema.parse(JSON.parse(JSON.stringify(raw)))).toEqual(project)
        fetchedParts.length = 0
        expect(await resolveStudioCloudDocument(download, project.assets ?? [])).toEqual(project)
        expect(fetchedParts).toEqual([])
        if (language === 'python' && kind === 'pro') {
          expect(raw).not.toHaveProperty('files')
          expect(raw).not.toHaveProperty('extraFiles')
        }
      })
})

test('upload antigo do Pensa não substitui a versão restaurada; a descida preserva o rascunho como cópia', async () => {
  const id = `pensa-${'a'.repeat(32)}`
  const local = { id, name: 'Edição ainda neste aparelho', updatedAt: 2000 }
  const restored = { id, name: 'Versão restaurada pelo Pensa', updatedAt: 3000 }
  const fake = fakeStudio([local])
  const { cloud, uploads } = fakeCloud(
    new Map([
      [id, { json: JSON.stringify(restored), summary: summaryOf(restored, { revision: 8 }) }],
    ]),
  )
  const marks = createMemorySyncedMarks()
  marks.set(id, 1000, 5)
  // A restauração v2 que este aparelho ainda não alcançou (a marca que o transporte do Pensa
  // guarda ao ver a jornada restaurada): só ela inverte a regra do conflito.
  let restoreMark: number | null = 8
  const cleared: string[] = []
  const sync = createStudioCloudSync({
    studio: fake.studio,
    cloud,
    viewerId: 'v1',
    marks,
    pensaRestore: {
      revision: (itemId) => (itemId === id ? restoreMark : null),
      clear: (itemId) => {
        cleared.push(itemId)
        restoreMark = null
      },
    },
  })
  const detach = sync.attach()
  try {
    fake.mirror()?.onChanged(id)
    const stale = uploads.get(id)!.onStale!
    await expect(stale({ itemId: id, currentRevision: 8 })).rejects.toThrow()
    expect(marks.revision(id)).toBe(5)
    expect(fake.imported).toEqual([])
    cloud.getItemState = () => ({
      status: 'error',
      code: 'CREATION_REOPEN_REQUIRED',
      lastError: 'Reabra o jogo',
    })
    const enqueue = spyOn(cloud, 'enqueueUpload')
    fake.openIds.add(id)
    await sync.pullMissing()
    expect(fake.projects.get(id)?.name).toBe(local.name)
    expect(marks.revision(id)).toBe(5)
    expect(enqueue).not.toHaveBeenCalled()
    fake.openIds.delete(id)
    await sync.pullMissing()
    expect(fake.projects.get(id)?.name).toBe(restored.name)
    expect(fake.projects.get(`${id}-copia`)?.name).toBe(`${local.name} (deste computador)`)
    expect(marks.revision(id)).toBe(8)
    expect(enqueue.mock.calls.some(([itemId]) => itemId === id)).toBe(true)
    expect(await uploads.get(id)!.produce()).toBeNull()
    // A restaurada chegou: a marca de pendência cumpriu o papel e sai.
    expect(cleared).toEqual([id])
  } finally {
    detach()
  }
})

test('A2: conflito de um jogo do Pensa SEM restauração pendente segue a regra de sempre (dois aparelhos, plano v1)', async () => {
  const id = `pensa-${'b'.repeat(32)}`
  const local = { id, name: 'Nave', updatedAt: 500 }
  const remoteProject = { id, name: 'Nave', updatedAt: 300 }
  const fake = fakeStudio([local])
  const { cloud, uploads } = fakeCloud(
    new Map([
      [
        id,
        { json: JSON.stringify(remoteProject), summary: summaryOf(remoteProject, { revision: 4 }) },
      ],
    ]),
  )
  const marks = createMemorySyncedMarks()
  const sync = createStudioCloudSync({
    studio: fake.studio,
    cloud,
    viewerId: 'v1',
    marks,
    pensaRestore: { revision: () => null, clear: () => {} },
  })
  const detach = sync.attach()
  try {
    fake.mirror()?.onChanged(id)
    // Sem "reabra o jogo": a versão da nuvem vira a cópia e o jogo daqui fica ligado ao plano.
    await uploads.get(id)?.onStale?.({ itemId: id })
    expect(fake.imported).toEqual(['Nave (de outro aparelho)'])
    expect(fake.projects.get(id)?.updatedAt).toBe(500)
    expect(marks.revision(id)).toBe(4)
    expect((await uploads.get(id)?.produce())?.meta?.baseRevision).toBe(4)
  } finally {
    detach()
  }
})

test('A2: restauração que este aparelho JÁ alcançou não pede para reabrir', async () => {
  const id = `pensa-${'c'.repeat(32)}`
  const local = { id, name: 'Nave', updatedAt: 900 }
  const remoteProject = { id, name: 'Nave', updatedAt: 950 }
  const fake = fakeStudio([local])
  const { cloud, uploads } = fakeCloud(
    new Map([
      [
        id,
        {
          json: JSON.stringify(remoteProject),
          summary: summaryOf(remoteProject, { revision: 11 }),
        },
      ],
    ]),
  )
  const marks = createMemorySyncedMarks()
  marks.set(id, 800, 8)
  const sync = createStudioCloudSync({
    studio: fake.studio,
    cloud,
    viewerId: 'v1',
    marks,
    // A restauração foi a 8 e a marca daqui já está nela: o conflito de agora é de dois aparelhos.
    pensaRestore: { revision: () => 8, clear: () => {} },
  })
  const detach = sync.attach()
  try {
    fake.mirror()?.onChanged(id)
    await uploads.get(id)?.onStale?.({ itemId: id })
    expect(fake.imported).toEqual(['Nave (de outro aparelho)'])
    expect(marks.revision(id)).toBe(11)
  } finally {
    detach()
  }
})

const summaryOf = (
  p: StudioProjectLike,
  over: Partial<CloudCreationSummary> = {},
): CloudCreationSummary => ({
  itemId: p.id,
  name: p.name,
  kind: 'classic',
  itemUpdatedAt: p.updatedAt,
  revision: 1,
  bytes: 10,
  thumb: null,
  syncedAt: p.updatedAt,
  ...over,
})
const remoteOf = (projects: StudioProjectLike[]) =>
  new Map(projects.map((p) => [p.id, { json: JSON.stringify(p), summary: summaryOf(p) }]))

test('o aviso de saída acompanha só o jogo aberto e sai após a confirmação ou ao desmontar', () => {
  const { cloud } = fakeCloud(new Map())
  let refresh = () => {}
  let pending = 'outro'
  cloud.subscribeItems = (listener) => {
    refresh = listener
    return () => {
      refresh = () => {}
    }
  }
  cloud.getItemState = (id) => ({
    status: id === pending ? 'saving' : 'saved',
    lastError: null,
    code: null,
  })
  const stop = guardStudioUpload(cloud, 'jogo', window)
  const prevented = () => {
    const event = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(event)
    return event.defaultPrevented
  }
  try {
    expect(prevented()).toBe(false)
    pending = 'jogo'
    refresh()
    expect(prevented()).toBe(true)
    pending = ''
    refresh()
    expect(prevented()).toBe(false)
    pending = 'jogo'
    refresh()
  } finally {
    stop()
  }
  expect(prevented()).toBe(false)
})

describe('createStudioCloudSync — attach', () => {
  test('toda gravação local enfileira o projeto INTEIRO relido do disco, com o nome cortado em 120; a marca só avança no commit', async () => {
    const longName = 'N'.repeat(200)
    const fake = fakeStudio([{ id: 'p1', name: longName, kind: 'pro', updatedAt: 1000 }])
    const { cloud, uploads } = fakeCloud(new Map())
    const marks = createMemorySyncedMarks()
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    const scheduled = spyOn(cloud, 'enqueueUpload')
    const detach = sync.attach()
    expect(fake.mirror()).not.toBeNull()
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    expect(job).toBeDefined()
    const snapshot = await job?.produce()
    expect(snapshot?.meta?.name?.length).toBe(120)
    expect(snapshot?.meta?.kind).toBe('pro')
    expect(snapshot?.meta?.updatedAt).toBe(1000)
    expect(JSON.parse(snapshot?.json ?? '{}').id).toBe('p1')
    expect(fake.namespaces.load).toEqual(['v1'])
    expect(marks.get('p1')).toBeUndefined()
    job?.onUploaded?.({ itemId: 'p1', updatedAt: 1000, revision: 1 })
    expect(marks.get('p1')).toBe(1000)
    expect(scheduled.mock.calls[0]?.[4]).toBe('immediate')
    fake.mirror()?.onChanged('p1')
    expect(scheduled.mock.calls[1]?.[4]).toBe('idle')
    // Projeto que sumiu antes de subir: nada sobe.
    fake.mirror()?.onChanged('nao-existe')
    expect(await uploads.get('nao-existe')?.produce()).toBeNull()
    detach()
    expect(fake.mirror()).toBeNull()
  })

  test('nada mudou desde a última sincronia confirmada (marca = updatedAt do disco): o produtor devolve null e nada sobe', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, uploads } = fakeCloud(new Map())
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 3)
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    fake.mirror()?.onChanged('p1')
    expect(await uploads.get('p1')?.produce()).toBeNull()
    // Uma edição nova (updatedAt diferente) volta a subir, com a base conhecida.
    fake.projects.set('p1', { id: 'p1', name: 'Nave', updatedAt: 1001 })
    const snapshot = await uploads.get('p1')?.produce()
    expect(snapshot?.meta?.updatedAt).toBe(1001)
    expect(snapshot?.meta?.baseRevision).toBe(3)
  })

  test('apagar grava a lápide COM a revisão conhecida e o DELETE leva essa base (nunca 0); a confirmação marca como enviada', () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, removed } = fakeCloud(new Map())
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 5)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    // A marca some, mas a revisão que ela conhecia foi para a LÁPIDE antes (o defeito de
    // 06/09: apagar a marca primeiro mandava base 0, o members recusava e o jogo voltava).
    expect(marks.get('p1')).toBeUndefined()
    expect(marks.revision('p1')).toBeUndefined()
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: false, revision: 5 })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([['p1', 5]])
    removed[0]?.onRemoved?.({ revision: 5 })
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: true, revision: 5 })
  })

  test('sem revisão conhecida (nunca subiu daqui) a lápide nasce sem revisão e o DELETE sai com base 0', () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, removed } = fakeCloud(new Map())
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: false, revision: null })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([['p1', 0]])
    removed[0]?.onRemoved?.({ revision: 3 })
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: true, revision: 3 })
  })

  test('409 no DELETE com a nuvem na MESMA história (lápide sem revisão, corrente 5): reenvia UMA vez com a 5 e não restaura nada', async () => {
    const p1 = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([p1])
    const { cloud, removed } = fakeCloud(remoteOf([p1]))
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    await removed[0]?.onStale?.({ itemId: 'p1', currentRevision: 5 })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([
      ['p1', 0],
      ['p1', 5],
    ])
    expect(fake.restored).toEqual([])
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: false, revision: 5 })
    removed[1]?.onRemoved?.({ revision: 5 })
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: true, revision: 5 })
  })

  test('409 sem `currentRevision` (members antigo): a revisão vem do download e o reenvio a usa', async () => {
    const p1 = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([p1])
    const { cloud, removed } = fakeCloud(remoteOf([p1]))
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000)
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    await removed[0]?.onStale?.({ itemId: 'p1' })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([
      ['p1', 0],
      ['p1', 1],
    ])
    expect(fake.restored).toEqual([])
  })

  test('409 com revisão MAIOR que a conhecida (alguém editou depois): restaura no mesmo id, a marca conhece a revisão nova e a lápide só sai DEPOIS de gravar', async () => {
    const mine = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const theirs = { id: 'p1', name: 'Nave v2', updatedAt: 2000 }
    const fake = fakeStudio([mine])
    const { cloud, removed } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(theirs), summary: summaryOf(theirs, { revision: 7 }) }],
      ]),
    )
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 5)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: false, revision: 5 })
    await removed[0]?.onStale?.({ itemId: 'p1', currentRevision: 7 })
    expect(fake.restored).toEqual([{ id: 'p1', expectedId: 'p1' }])
    expect(fake.projects.get('p1')?.name).toBe('Nave v2')
    expect(marks.revision('p1')).toBe(7)
    expect(marks.tombstone('p1')).toBeUndefined()
    // Nenhum DELETE a mais: a exclusão velha perdeu para a edição remota.
    expect(removed).toHaveLength(1)
  })

  test('a descida que restauraria falha (rede): a lápide SOBREVIVE e nada volta', async () => {
    const p1 = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([p1])
    const { cloud, removed } = fakeCloud(remoteOf([p1]))
    cloud.download = async () => {
      throw new Error('rede caiu')
    }
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 5)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    await expect(removed[0]?.onStale?.({ itemId: 'p1', currentRevision: 7 })).rejects.toThrow(
      'rede caiu',
    )
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: false, revision: 5 })
    expect(fake.restored).toEqual([])
  })

  test('409 mas a nuvem já não tem o item (apagado lá também): a lápide vira enviada, nada restaura', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, removed } = fakeCloud(new Map())
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 5)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    await removed[0]?.onStale?.({ itemId: 'p1' })
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: true, revision: 5 })
    expect(fake.restored).toEqual([])
    expect(removed).toHaveLength(1)
  })

  test('a descida reenvia um DELETE não confirmado com a revisão da NUVEM como base (a lápide não a conhecia)', async () => {
    const p1 = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([])
    const { cloud, removed } = fakeCloud(
      new Map([['p1', { json: JSON.stringify(p1), summary: summaryOf(p1, { revision: 3 }) }]]),
    )
    const marks = createMemorySyncedMarks()
    marks.setTombstone('p1', { at: 500, sent: false, revision: null })
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([['p1', 3]])
    expect(fake.restored).toEqual([])
    expect(marks.tombstone('p1')).toEqual({ at: 500, sent: false, revision: null })
    removed[0]?.onRemoved?.({ revision: 3 })
    expect(marks.tombstone('p1')).toEqual({ at: 500, sent: true, revision: 3 })
  })

  test('detach de uma fila antiga não remove o mirror instalado pela fila nova', () => {
    const fake = fakeStudio()
    const first = createStudioCloudSync({
      studio: fake.studio,
      cloud: fakeCloud(new Map()).cloud,
      viewerId: 'perfil-a',
      marks: createMemorySyncedMarks(),
    })
    const second = createStudioCloudSync({
      studio: fake.studio,
      cloud: fakeCloud(new Map()).cloud,
      viewerId: 'perfil-b',
      marks: createMemorySyncedMarks(),
    })

    const detachFirst = first.attach()
    const detachSecond = second.attach()
    const newestMirror = fake.mirror()
    detachFirst()
    expect(fake.mirror()).toBe(newestMirror)
    detachSecond()
    expect(fake.mirror()).toBeNull()
  })
})

describe('createStudioCloudSync — pullMissing', () => {
  test('desce o que só existe na nuvem (id conferido no restauro) e sobe o que só existe aqui', async () => {
    const soLocal = { id: 'local-1', name: 'Local', updatedAt: 500 }
    const soNuvem = { id: 'nuvem-1', name: 'Nuvem', updatedAt: 700 }
    const fake = fakeStudio([soLocal])
    const { cloud, uploads } = fakeCloud(remoteOf([soNuvem]))
    const marks = createMemorySyncedMarks()
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    expect(fake.restored).toEqual([{ id: 'nuvem-1', expectedId: 'nuvem-1' }])
    // A lista LEVE do perfil (sem capas), não a do adapter com capas.
    expect(fake.namespaces.listLight).toEqual(['v1'])
    expect(fake.namespaces.list).toEqual([])
    expect(fake.namespaces.restore).toEqual(['v1'])
    expect(fake.projects.has('nuvem-1')).toBe(true)
    expect(marks.get('nuvem-1')).toBe(700)
    expect(uploads.has('local-1')).toBe(true)
    expect(uploads.has('nuvem-1')).toBe(false)
  })

  test('JSON da nuvem com id diferente do item é recusado ANTES de gravar (nada restaurado)', async () => {
    const fake = fakeStudio()
    const wrong = { id: 'outro', name: 'X', updatedAt: 1 }
    const remote = new Map([
      ['nuvem-1', { json: JSON.stringify(wrong), summary: summaryOf({ ...wrong, id: 'nuvem-1' }) }],
    ])
    const { cloud } = fakeCloud(remote)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    await sync.pullMissing()
    expect(fake.restored).toEqual([])
    expect(fake.projects.size).toBe(0)
  })

  test('conflito real: a cópia "(deste computador)" nasce (e sobe) e a nuvem substitui; sem conflito, sem cópia', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 120 }
    const remoteProject = { id: 'p1', name: 'Nave', updatedAt: 200 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(remoteOf([remoteProject]))
    const marks = createMemorySyncedMarks()
    marks.set('p1', 80) // editou aqui depois da última sincronia
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    expect(fake.imported).toEqual(['Nave (deste computador)'])
    expect(fake.projects.get('p1')?.updatedAt).toBe(200)
    expect(uploads.has('p1-copia')).toBe(true)

    // Ida e volta sem conflito: a marca avançou com o commit → só baixa.
    const fake2 = fakeStudio([{ id: 'p2', name: 'Jogo', updatedAt: 120 }])
    const { cloud: cloud2 } = fakeCloud(remoteOf([{ id: 'p2', name: 'Jogo', updatedAt: 150 }]))
    const marks2 = createMemorySyncedMarks()
    marks2.set('p2', 120)
    const sync2 = createStudioCloudSync({
      studio: fake2.studio,
      cloud: cloud2,
      viewerId: 'v1',
      marks: marks2,
    })
    await sync2.pullMissing()
    expect(fake2.imported).toEqual([])
    expect(fake2.projects.get('p2')?.updatedAt).toBe(150)
  })

  test('descida RECUSADA pela validação (bloco desconhecido nesta versão) em conflito real: nem cópia órfã, nem restauro — o local fica intacto', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 120 }
    const remoteProject = { id: 'p1', name: 'Nave', updatedAt: 200, rejectMe: true }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        [
          'p1',
          { json: JSON.stringify(remoteProject), summary: summaryOf({ ...local, updatedAt: 200 }) },
        ],
      ]),
    )
    const marks = createMemorySyncedMarks()
    marks.set('p1', 80)
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    await sync.pullMissing()
    // Duas cargas: zero cópias "(deste computador)", nada restaurado, marca parada.
    expect(fake.imported).toEqual([])
    expect(fake.restored).toEqual([])
    expect(fake.projects.get('p1')?.updatedAt).toBe(120)
    expect(uploads.has('p1-copia')).toBe(false)
    expect(marks.get('p1')).toBe(80)
  })

  test('base vencida no upload (`onStale`): a versão da nuvem vira "(de outro aparelho)" (id novo, sobe), a marca conhece a revisão dela e o jogo daqui sobe de novo', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 500 }
    const remoteProject = { id: 'p1', name: 'Nave', updatedAt: 300 }
    const fake = fakeStudio([local])
    const remote = new Map([
      [
        'p1',
        {
          json: JSON.stringify(remoteProject),
          summary: summaryOf(remoteProject, { revision: 4 }),
        },
      ],
    ])
    const { cloud, uploads } = fakeCloud(remote)
    const marks = createMemorySyncedMarks()
    const copies: string[] = []
    const sync = createStudioCloudSync({
      onConflictCopy: (name) => copies.push(name),
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
    })
    sync.attach()
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    expect((await job?.produce())?.meta?.baseRevision).toBe(0)
    await job?.onStale?.({ itemId: 'p1' })
    expect(fake.imported).toEqual(['Nave (de outro aparelho)'])
    expect(copies).toEqual(['Nave (de outro aparelho)'])
    expect(uploads.has('p1-copia')).toBe(true)
    // O jogo daqui continua com o id dele e sobe com a base certa (a revisão da nuvem).
    expect(fake.projects.get('p1')?.updatedAt).toBe(500)
    expect(marks.revision('p1')).toBe(4)
    expect((await uploads.get('p1')?.produce())?.meta?.baseRevision).toBe(4)
  })

  test('nuvem fora do ar / índice indisponível: não lança e não mexe no local', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1 }])
    const { cloud } = fakeCloud(new Map())
    cloud.list = async () => {
      throw new TypeError('Failed to fetch')
    }
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    await expect(sync.pullMissing()).resolves.toBeUndefined()
    expect(fake.restored).toEqual([])
  })

  test('cancelPull encerra uma descida pendurada sem restaurar no perfil antigo', async () => {
    const remoteProject = { id: 'nuvem-1', name: 'Nuvem', updatedAt: 700 }
    const fake = fakeStudio()
    const { cloud } = fakeCloud(remoteOf([remoteProject]))
    cloud.download = async () => new Promise(() => {})
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'perfil-antigo',
      marks: createMemorySyncedMarks(),
    })

    const pull = sync.pullMissing()
    await Bun.sleep(0)
    sync.cancelPull()

    await expect(
      Promise.race([pull.then(() => 'settled'), Bun.sleep(100).then(() => 'timeout')]),
    ).resolves.toBe('settled')
    expect(fake.restored).toEqual([])
  })
})

describe('createStudioCloudSync — partes (assets separados do programa)', () => {
  test('projeto COM assets sobe como MANIFESTO + uma parte por asset (hash = SHA-256 do JSON canônico, na ordem); sem assets sobe o Project inteiro', async () => {
    const project: StudioProjectLike = {
      id: 'p1',
      name: 'Nave',
      updatedAt: 10,
      assets: [
        asset('nave', 'data:image/png;base64,AAAA'),
        asset('tiro', 'data:image/png;base64,BBBB'),
      ],
    }
    const fake = fakeStudio([project])
    const { cloud, uploads } = fakeCloud(new Map())
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    fake.mirror()?.onChanged('p1')
    const snapshot = await uploads.get('p1')?.produce()
    const manifest = JSON.parse(snapshot?.json ?? '{}') as unknown
    expect(isStudioPartsManifest(manifest)).toBe(true)
    if (!isStudioPartsManifest(manifest)) throw new Error('sem manifesto')
    expect(manifest.program).toMatchObject({ id: 'p1', name: 'Nave', updatedAt: 10, assets: [] })
    const expected = await Promise.all(
      (project.assets ?? []).map((a) => sha256Hex(canonicalJson(a))),
    )
    expect(manifest.assets).toEqual(expected)
    expect(snapshot?.parts?.map((p) => p.hash)).toEqual(expected)
    // `text()` é o JSON canônico do asset (o que se hasheou).
    expect(await snapshot?.parts?.[0]?.text()).toBe(canonicalJson(project.assets?.[0]))
    // O manifesto NÃO carrega os dataUrls (é só o programa).
    expect(snapshot?.json.includes('AAAA')).toBe(false)
    expect(snapshot?.meta?.name).toBe('Nave')

    // Sem assets: fio simples (o `Project` inteiro, sem `parts`).
    const plain = await buildStudioCloudSnapshot({ id: 'p2', name: 'Só blocos', updatedAt: 1 })
    expect(plain.parts).toBeUndefined()
    expect(JSON.parse(plain.json)).toEqual({ id: 'p2', name: 'Só blocos', updatedAt: 1 })
    expect(isStudioPartsManifest(JSON.parse(plain.json))).toBe(false)
  })

  test('descida de um manifesto: monta o Project com as partes, baixando SÓ as que este aparelho não tem (mesmo hash reaproveita o local); blob antigo passa direto', async () => {
    const shared = asset('nave', 'data:image/png;base64,AAAA')
    const onlyCloud = asset('chefe', 'data:image/png;base64,CCCC')
    const localProject: StudioProjectLike = {
      id: 'p1',
      name: 'Nave',
      updatedAt: 10,
      assets: [shared, asset('velho', 'data:image/png;base64,VVVV')],
    }
    const cloudProject: StudioProjectLike = {
      id: 'p1',
      name: 'Nave v2',
      updatedAt: 20,
      // A ordem do manifesto manda (e hash repetido é permitido).
      assets: [onlyCloud, shared, onlyCloud],
    }
    const legacy: StudioProjectLike = { id: 'leg', name: 'Antigo', updatedAt: 5 }
    const fake = fakeStudio([localProject])
    const remote = new Map<
      string,
      { summary: CloudCreationSummary; json: string; parts?: Map<string, string> }
    >([
      ['p1', await remotePartsOf(cloudProject)],
      ['leg', { json: JSON.stringify(legacy), summary: summaryOf(legacy) }],
    ])
    const { cloud, fetchedParts } = fakeCloud(remote)
    const marks = createMemorySyncedMarks()
    // Este aparelho conhece a revisão 1 de p1 com updatedAt 10; a nuvem está na 2 (mais nova).
    marks.set('p1', 10, 1)
    const p1 = remote.get('p1')
    if (p1) p1.summary.revision = 2
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    const restored = fake.projects.get('p1') as StudioProjectLike
    expect(restored.name).toBe('Nave v2')
    expect(restored.assets).toEqual([onlyCloud, shared, onlyCloud])
    // Só a parte que faltava desceu (uma vez, mesmo citada duas vezes no manifesto).
    expect(fetchedParts).toEqual([await sha256Hex(canonicalJson(onlyCloud))])
    expect(fake.namespaces.assets).toEqual(['v1'])
    // O blob antigo (Project inteiro) restaurou igual.
    expect(fake.projects.get('leg')).toEqual(legacy)
    // `downloadProject` devolve o Project já resolvido (para o host).
    const direct = await sync.downloadProject('p1')
    expect((direct?.raw as StudioProjectLike).assets).toEqual([onlyCloud, shared, onlyCloud])
    expect(direct?.summary.revision).toBe(2)
    expect(await sync.downloadProject('nao-existe')).toBeNull()
  })

  test('manifesto cuja parte não está na revisão (ou não desce) é RECUSADO: nada é gravado', async () => {
    const cloudProject: StudioProjectLike = {
      id: 'p1',
      name: 'Quebrado',
      updatedAt: 20,
      assets: [asset('sumida', 'data:image/png;base64,SSSS')],
    }
    const entry = await remotePartsOf(cloudProject)
    entry.parts.clear() // o R2 não tem a parte
    const fake = fakeStudio()
    const { cloud } = fakeCloud(new Map([['p1', entry]]))
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    await sync.pullMissing()
    expect(fake.restored).toEqual([])
    expect(fake.projects.has('p1')).toBe(false)
  })
})

describe('createStudioCloudSync — projeto aberto, edição no meio, restauro avulso', () => {
  test('conflito real com o projeto ABERTO no editor: nem cópia "(deste computador)" nem restauro (pulado); ao fechar, a próxima descida resolve com cópia + restauro', async () => {
    const localP = { id: 'p1', name: 'Nave', updatedAt: 120 }
    const cloudP = { id: 'p1', name: 'Nave da nuvem', updatedAt: 200 }
    const fake = fakeStudio([localP])
    fake.openIds.add('p1')
    const { cloud } = fakeCloud(remoteOf([cloudP]))
    const marks = createMemorySyncedMarks()
    marks.set('p1', 80, 1) // os dois lados mudaram desde a marca: conflito real
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    expect(fake.imported).toEqual([])
    expect(fake.restored).toEqual([])
    expect(fake.projects.get('p1')?.name).toBe('Nave')
    // A lista LEVE foi a usada (não o adapter com capas).
    expect(fake.namespaces.listLight).toEqual(['v1'])
    // Fechou: a descida seguinte (de volta à lista) faz a cópia e restaura.
    fake.openIds.delete('p1')
    await sync.pullMissing()
    expect(fake.imported).toEqual(['Nave (deste computador)'])
    expect(fake.projects.get('p1')?.name).toBe('Nave da nuvem')
  })

  test('renomeado/editado no meio da descida (depois do retrato): o restauro NÃO passa por cima e a marca não avança', async () => {
    const localP = { id: 'p1', name: 'Nave', updatedAt: 120 }
    const cloudP = { id: 'p1', name: 'Nave da nuvem', updatedAt: 200 }
    const fake = fakeStudio([localP])
    const { cloud } = fakeCloud(remoteOf([cloudP]))
    const marks = createMemorySyncedMarks()
    marks.set('p1', 120, 1) // local intocado → desceria
    const slowDownload = cloud.download
    cloud.download = async (id, opts) => {
      // A criança renomeia enquanto a descida baixa.
      fake.projects.set('p1', { ...localP, name: 'Nave renomeada', updatedAt: 150 })
      return slowDownload(id, opts)
    }
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    expect(fake.projects.get('p1')?.name).toBe('Nave renomeada')
    expect(fake.restored).toEqual([])
    expect(marks.get('p1')).toBe(120)
  })

  test('`restoreProject(id)` baixa, restaura e AVANÇA a marca (a primeira edição não vira cópia "(de outro aparelho)")', async () => {
    const cloudP = { id: 'pensa-1', name: 'Missão', updatedAt: 300 }
    const fake = fakeStudio()
    const { cloud } = fakeCloud(remoteOf([cloudP]))
    const marks = createMemorySyncedMarks()
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    expect(await sync.restoreProject('pensa-1')).toBe(true)
    expect(fake.projects.get('pensa-1')?.name).toBe('Missão')
    expect(marks.get('pensa-1')).toBe(300)
    expect(marks.revision('pensa-1')).toBe(1)
    expect(await sync.restoreProject('nao-existe')).toBe(false)
  })
})

describe('createStudioCloudSync, review 06/09: apagar com um upload em voo e o 2º 409 do DELETE', () => {
  test('a lápide que nasce DEPOIS de o envio começar sobrevive à confirmação (revisão nova) e é promovida a ela; a descida não restaura e o DELETE reenvia com essa base', async () => {
    const p1 = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([p1])
    const { cloud, uploads, removed } = fakeCloud(
      new Map([['p1', { json: JSON.stringify(p1), summary: summaryOf(p1, { revision: 4 }) }]]),
    )
    const marks = createMemorySyncedMarks()
    marks.set('p1', 900, 3)
    let clock = 100
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => clock,
    })
    sync.attach()
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    // O produtor lê o disco: o envio começa em 100, com a base 3.
    expect((await job?.produce())?.meta?.baseRevision).toBe(3)
    // A criança apaga com o upload em voo: a lápide nasce em 101, com a revisão 3.
    clock = 101
    fake.projects.delete('p1')
    fake.mirror()?.onDeleted('p1')
    expect(marks.tombstone('p1')).toEqual({ at: 101, sent: false, revision: 3 })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([['p1', 3]])
    // O commit confirma a revisão 4: a lápide FICA (não enviada) e passa a conhecer a 4.
    job?.onUploaded?.({ itemId: 'p1', updatedAt: 1000, revision: 4 })
    expect(marks.tombstone('p1')).toEqual({ at: 101, sent: false, revision: 4 })
    // A descida vê a nuvem na 4 = a revisão da lápide: nada de "editado em outro aparelho";
    // reenvia a remoção com a base que a nuvem listou e NÃO restaura.
    await sync.pullMissing()
    expect(fake.restored).toEqual([])
    expect(fake.projects.has('p1')).toBe(false)
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([
      ['p1', 3],
      ['p1', 4],
    ])
    expect(marks.tombstone('p1')).toEqual({ at: 101, sent: false, revision: 4 })
    // O DELETE original (base 3) leva 409 com a corrente 4: mesma história, reenvia com a 4.
    await removed[0]?.onStale?.({ itemId: 'p1', currentRevision: 4 })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([
      ['p1', 3],
      ['p1', 4],
      ['p1', 4],
    ])
    expect(fake.restored).toEqual([])
    removed[2]?.onRemoved?.({ revision: 4 })
    expect(marks.tombstone('p1')).toEqual({ at: 101, sent: true, revision: 4 })
  })

  test('caso normal: apagar e DEPOIS salvar de novo o mesmo id limpa a lápide na confirmação', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, uploads } = fakeCloud(new Map())
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 3)
    let clock = 100
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => clock,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    expect(marks.tombstone('p1')).toEqual({ at: 100, sent: false, revision: 3 })
    // O id voltou (recriado) e sobe DEPOIS da exclusão: a confirmação limpa a lápide.
    clock = 101
    fake.projects.set('p1', { id: 'p1', name: 'Nave de novo', updatedAt: 2000 })
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    expect((await job?.produce())?.meta?.updatedAt).toBe(2000)
    job?.onUploaded?.({ itemId: 'p1', updatedAt: 2000, revision: 4 })
    expect(marks.tombstone('p1')).toBeUndefined()
    expect(marks.get('p1')).toBe(2000)
    expect(marks.revision('p1')).toBe(4)
  })

  test('2º 409 no DELETE (`retried`): a corrente cresceu de novo → restaura no mesmo id, a marca conhece a revisão da nuvem e a lápide só sai DEPOIS de gravar', async () => {
    const mine = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const theirs = { id: 'p1', name: 'Nave v3', updatedAt: 3000 }
    const fake = fakeStudio([mine])
    const { cloud, removed } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(theirs), summary: summaryOf(theirs, { revision: 9 }) }],
      ]),
    )
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000) // sem revisão: a lápide nasce sem revisão e o DELETE sai com base 0
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    // 1º 409: mesma história (lápide sem revisão), reenvia UMA vez com a 5.
    await removed[0]?.onStale?.({ itemId: 'p1', currentRevision: 5 })
    expect(removed.map((r) => [r.itemId, r.baseRevision])).toEqual([
      ['p1', 0],
      ['p1', 5],
    ])
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: false, revision: 5 })
    // A lápide ainda existe na hora de GRAVAR o restauro (só sai depois).
    const tombstoneAtRestore: unknown[] = []
    const restore = fake.studio.restoreProjectFromCloud
    fake.studio.restoreProjectFromCloud = async (raw, opts) => {
      tombstoneAtRestore.push(marks.tombstone('p1'))
      return restore(raw, opts)
    }
    // 2º 409 (`retried`): a corrente é 9 > 5, alguém editou entre os dois envios → restaura.
    await removed[1]?.onStale?.({ itemId: 'p1', currentRevision: 9 })
    expect(fake.restored).toEqual([{ id: 'p1', expectedId: 'p1' }])
    expect(fake.projects.get('p1')?.name).toBe('Nave v3')
    expect(marks.revision('p1')).toBe(9)
    expect(tombstoneAtRestore).toEqual([{ at: 77, sent: false, revision: 5 }])
    expect(marks.tombstone('p1')).toBeUndefined()
    // Nenhum 3º DELETE: o reenvio é UMA vez só.
    expect(removed).toHaveLength(2)
  })

  test('2º 409 sem `currentRevision` com a nuvem já sem o item: a lápide vira enviada, nada restaura', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, removed } = fakeCloud(new Map()) // download → null
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks,
      now: () => 77,
    })
    sync.attach()
    fake.mirror()?.onDeleted('p1')
    await removed[0]?.onStale?.({ itemId: 'p1', currentRevision: 5 })
    await removed[1]?.onStale?.({ itemId: 'p1' })
    expect(marks.tombstone('p1')).toEqual({ at: 77, sent: true, revision: 5 })
    expect(fake.restored).toEqual([])
    expect(removed).toHaveLength(2)
  })
})

describe('createStudioCloudSync — a capa do card viaja (26/09/2026)', () => {
  const CAPA = 'data:image/jpeg;base64,CAPA'
  const OUTRA = 'data:image/jpeg;base64,OUTRA'

  test('o produtor manda `meta.thumb` com a miniatura deste aparelho (ou null sem capa)', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    fake.thumbs.set('p1', CAPA)
    const { cloud, uploads } = fakeCloud(new Map())
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    fake.mirror()?.onChanged('p1')
    expect((await uploads.get('p1')?.produce())?.meta?.thumb).toBe(CAPA)
    fake.thumbs.delete('p1')
    expect((await uploads.get('p1')?.produce())?.meta?.thumb).toBeNull()
  })

  test('`onThumbChanged` sobe SÓ pela capa (mesmo updatedAt, revisão nova) enquanto a nuvem não tem miniatura; depois de confirmada, não sobe de novo', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(local), summary: summaryOf(local, { thumb: null }) }],
      ]),
    )
    const marks = createMemorySyncedMarks()
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    // Iguais dos dois lados: a marca conhece o `updatedAt` e nada sobe por `onChanged`.
    expect(marks.get('p1')).toBe(1000)
    uploads.clear()
    fake.mirror()?.onChanged('p1')
    expect(await uploads.get('p1')?.produce()).toBeNull()
    // A captura ao sair do editor grava a capa: sobe só por ela.
    fake.thumbs.set('p1', CAPA)
    uploads.clear()
    fake.mirror()?.onThumbChanged?.('p1')
    const job = uploads.get('p1')
    expect(job).toBeDefined()
    const snapshot = await job?.produce()
    expect(snapshot?.meta?.thumb).toBe(CAPA)
    expect(snapshot?.meta?.updatedAt).toBe(1000)
    expect(snapshot?.meta?.baseRevision).toBe(1)
    job?.onUploaded?.({ itemId: 'p1', updatedAt: 1000, revision: 2 })
    expect(marks.revision('p1')).toBe(2)
    // A nuvem já tem a capa: uma captura nova não gera revisão à toa (vai de carona nas edições).
    uploads.clear()
    fake.thumbs.set('p1', OUTRA)
    fake.mirror()?.onThumbChanged?.('p1')
    expect(uploads.has('p1')).toBe(false)
  })

  test('a nuvem já listou miniatura: `onThumbChanged` não sobe nada', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(local), summary: summaryOf(local, { thumb: CAPA }) }],
      ]),
    )
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    await sync.pullMissing()
    uploads.clear()
    fake.thumbs.set('p1', OUTRA)
    fake.mirror()?.onThumbChanged?.('p1')
    expect(uploads.has('p1')).toBe(false)
  })

  test('a descida grava a miniatura listada junto com o snapshot (o card nasce com capa sem abrir o jogo); `restoreProject` idem', async () => {
    const soNuvem = { id: 'nuvem-1', name: 'Nuvem', updatedAt: 700 }
    const fake = fakeStudio([])
    const remote = new Map([
      ['nuvem-1', { json: JSON.stringify(soNuvem), summary: summaryOf(soNuvem, { thumb: CAPA }) }],
    ])
    const { cloud } = fakeCloud(remote)
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    await sync.pullMissing()
    expect(fake.restoredThumbs).toEqual([CAPA])
    expect(fake.thumbs.get('nuvem-1')).toBe(CAPA)
    fake.projects.delete('nuvem-1')
    fake.thumbs.delete('nuvem-1')
    expect(await sync.restoreProject('nuvem-1')).toBe(true)
    expect(fake.restoredThumbs).toEqual([CAPA, CAPA])
  })

  test('adoção: um jogo que já existia aqui sem capa, igual ao da nuvem, recebe a miniatura listada sem baixar blob', async () => {
    const igual = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([igual])
    const { cloud, fetchedParts } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(igual), summary: summaryOf(igual, { thumb: CAPA }) }],
      ]),
    )
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    await sync.pullMissing()
    expect(fake.restored).toEqual([])
    expect(fetchedParts).toEqual([])
    expect(fake.thumbs.get('p1')).toBe(CAPA)
  })

  test('base vencida com a nuvem na MESMA versão daqui (só a revisão é nova): avança a marca e sobe de novo, SEM cópia "(de outro aparelho)"', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(local), summary: summaryOf(local, { revision: 4 }) }],
      ]),
    )
    const marks = createMemorySyncedMarks()
    marks.set('p1', 1000, 1)
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    fake.projects.set('p1', { ...local, updatedAt: 1001 })
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    expect((await job?.produce())?.meta?.baseRevision).toBe(1)
    await job?.onStale?.({ itemId: 'p1' })
    expect(fake.imported).toEqual([])
    expect(marks.revision('p1')).toBe(4)
    expect((await uploads.get('p1')?.produce())?.meta?.baseRevision).toBe(4)
  })
})

describe('createStudioCloudSync — full review da capa (26/09/2026)', () => {
  const CAPA = 'data:image/jpeg;base64,CAPA'

  test('A1: o prazo da lista é POR PÁGINA (chega ao cliente como `pageTimeoutMs`): uma lista de várias páginas que soma mais que o prazo desce inteira', async () => {
    const soNuvem = { id: 'nuvem-1', name: 'Nuvem', updatedAt: 700 }
    const fake = fakeStudio([])
    const { cloud } = fakeCloud(remoteOf([soNuvem]))
    const opcoes: Array<number | undefined> = []
    cloud.list = async (options) => {
      opcoes.push(options?.pageTimeoutMs)
      // Três páginas de 20 ms: 60 ms somados, o dobro do prazo de UMA página (30 ms).
      for (let pagina = 0; pagina < 3; pagina += 1) await Bun.sleep(20)
      return [summaryOf(soNuvem)]
    }
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
      listTimeoutMs: 30,
    })
    await sync.pullMissing()
    expect(opcoes).toEqual([30])
    expect(fake.restored.map((r) => r.id)).toEqual(['nuvem-1'])
  })

  test('A1: uma página que estoura o prazo sai no console (`[criacoes-nuvem]`) e o passe não mexe no local', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1 }])
    const { cloud } = fakeCloud(new Map())
    cloud.list = async () => {
      throw new CloudListTimeoutError(1, 30)
    }
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
      listTimeoutMs: 30,
    })
    const warn = spyOn(console, 'warn').mockImplementation(() => {})
    try {
      await expect(sync.pullMissing()).resolves.toBeUndefined()
      const avisos = warn.mock.calls.map(([mensagem]) => String(mensagem))
      expect(avisos.some((m) => m.startsWith('[criacoes-nuvem]') && m.includes('prazo'))).toBe(true)
    } finally {
      warn.mockRestore()
    }
    expect(fake.restored).toEqual([])
  })

  test('B1: sem a lista da nuvem (a rota PRO só liga o espelho) a capa NÃO sobe sozinha; vai de carona na próxima edição', async () => {
    const fake = fakeStudio([{ id: 'p1', name: 'Nave', updatedAt: 1000 }])
    const { cloud, uploads } = fakeCloud(new Map())
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    fake.thumbs.set('p1', CAPA)
    fake.mirror()?.onThumbChanged?.('p1')
    expect(uploads.has('p1')).toBe(false)
    fake.mirror()?.onChanged('p1')
    expect((await uploads.get('p1')?.produce())?.meta?.thumb).toBe(CAPA)
  })

  test('B1: uma lista velha (sem capa) que chega DEPOIS da subida confirmada com capa não reabre a subida só pela capa', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(local), summary: summaryOf(local, { thumb: null }) }],
      ]),
    )
    const marks = createMemorySyncedMarks()
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    fake.thumbs.set('p1', CAPA)
    fake.mirror()?.onThumbChanged?.('p1')
    const job = uploads.get('p1')
    expect((await job?.produce())?.meta?.thumb).toBe(CAPA)
    job?.onUploaded?.({ itemId: 'p1', updatedAt: 1000, revision: 2 })
    // A mesma lista de antes (a nuvem "ainda" sem capa): não pode rebaixar o que foi confirmado.
    await sync.pullMissing()
    uploads.clear()
    fake.mirror()?.onThumbChanged?.('p1')
    expect(uploads.has('p1')).toBe(false)
  })

  test('B2: um `onChanged` que substitui o trabalho na fila não perde a subida pela capa', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(local), summary: summaryOf(local, { thumb: null }) }],
      ]),
    )
    const marks = createMemorySyncedMarks()
    const sync = createStudioCloudSync({ studio: fake.studio, cloud, viewerId: 'v1', marks })
    sync.attach()
    await sync.pullMissing()
    fake.thumbs.set('p1', CAPA)
    fake.mirror()?.onThumbChanged?.('p1')
    // O autosave chega antes de a fila produzir: a fila guarda UM trabalho por item.
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    const snapshot = await job?.produce()
    expect(snapshot?.meta?.thumb).toBe(CAPA)
    expect(snapshot?.meta?.updatedAt).toBe(1000)
    // Confirmada, a bandeira morre: a próxima edição sem mudança volta a devolver null.
    job?.onUploaded?.({ itemId: 'p1', updatedAt: 1000, revision: 2 })
    fake.mirror()?.onChanged('p1')
    expect(await uploads.get('p1')?.produce()).toBeNull()
  })

  test('B4: a cópia "(de outro aparelho)" nasce com a capa que a nuvem listou', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 500 }
    const remoteProject = { id: 'p1', name: 'Nave', updatedAt: 300 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        [
          'p1',
          {
            json: JSON.stringify(remoteProject),
            summary: summaryOf(remoteProject, { revision: 4, thumb: CAPA }),
          },
        ],
      ]),
    )
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    fake.mirror()?.onChanged('p1')
    const job = uploads.get('p1')
    await job?.produce()
    await job?.onStale?.({ itemId: 'p1' })
    expect(fake.imported).toEqual(['Nave (de outro aparelho)'])
    expect(fake.thumbs.get('p1-copia')).toBe(CAPA)
  })

  test('B7c: apagar o jogo esquece o que se sabia da capa dele (o mesmo id que volta não sobe pela capa até a nuvem o listar de novo)', async () => {
    const local = { id: 'p1', name: 'Nave', updatedAt: 1000 }
    const fake = fakeStudio([local])
    const { cloud, uploads } = fakeCloud(
      new Map([
        ['p1', { json: JSON.stringify(local), summary: summaryOf(local, { thumb: null }) }],
      ]),
    )
    const sync = createStudioCloudSync({
      studio: fake.studio,
      cloud,
      viewerId: 'v1',
      marks: createMemorySyncedMarks(),
    })
    sync.attach()
    await sync.pullMissing()
    fake.mirror()?.onDeleted('p1')
    uploads.clear()
    fake.thumbs.set('p1', CAPA)
    fake.mirror()?.onThumbChanged?.('p1')
    expect(uploads.has('p1')).toBe(false)
  })
})
