import { beforeEach, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createRef, StrictMode } from 'react'
import {
  readPintaLessonDocument,
  workshopAssetBundleToJson,
  writePintaLessonDocument,
} from '../assets/lesson'
import { COPY } from '../core/copy'
import { createPixelSpriteAsset } from '../core/project'
import { readPintaWorkshopBackup } from '../export/workshopDocument'
import { decodeWorkshopProjectedMap } from '../export/workshopProjection'
import { createMemoryPersistence } from '../state/memoryPersistence'
import { createPintaPersistence } from '../state/persistence'
import { createWorkshopPintaPersistence } from '../state/workshopPersistence'
import { automapFixture } from '../testing/automapFixture'
import { clearIdbMock } from '../testing/idbMock'
import { isPintaAuthoredMap } from '../tiles/automapping/model'
import { prepareMapRegions } from '../tiles/regionMap'
import { type PintaHandle, PintaLesson } from './PintaLesson'

beforeEach(clearIdbMock)

async function regional() {
  const { map, sheet, book } = await automapFixture()
  const prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book, updatedAt: 100 }
  const dependency = { ...sheet, updatedAt: 200 }
  const written = await writePintaLessonDocument(root, [dependency])
  if (!written.ok) throw Error(written.reason)
  return { root, dependency, json: written.json }
}

async function capture(ref: ReturnType<typeof createRef<PintaHandle>>) {
  await waitFor(() => expect(ref.current).toBeTruthy())
  const result: { document: Awaited<ReturnType<PintaHandle['captureDocument']>> } = {
    document: null,
  }
  await waitFor(async () => {
    await act(async () => {
      result.document = await ref.current!.captureDocument()
    })
    expect(result.document).not.toBeNull()
  })
  if (!result.document) throw Error('Documento confirmado esperado')
  return result.document
}

test('a aula regional captura raiz, regras e peças, sem escrever na galeria pessoal', async () => {
  const source = await regional()
  const ref = createRef<PintaHandle>()
  render(<PintaLesson initialDocument={source.json} handleRef={ref} />)
  const document = await capture(ref)
  const reopened = await readPintaLessonDocument(document.json)
  expect(reopened.ok).toBe(true)
  if (!reopened.ok) throw Error(reopened.reason)
  expect(reopened.root).toEqual(source.root)
  expect(reopened.assets.find((a) => a.id === source.dependency.id)).toEqual(source.dependency)
  expect(await createWorkshopPintaPersistence({ namespace: 'personal' }).listAllAssets()).toEqual(
    [],
  )
  expect(screen.queryByRole('button', { name: COPY.editor.back })).toBeNull()
  expect(() => ref.current!.getAsset()).toThrow()
})

test('reabrir usa a raiz guardada, mesmo quando outra dependência é mais recente', async () => {
  const source = await regional()
  const persistence = createWorkshopPintaPersistence({
    namespace: 'lesson:profile:block',
    lessonDocument: true,
  })
  const draft = { ...source.root, name: 'rascunho-da-crianca' }
  await persistence.lessonDocument!.seed({ rootId: draft.id, assets: [draft, source.dependency] })
  const ref = createRef<PintaHandle>()
  render(<PintaLesson initialDocument={source.json} persistence={persistence} handleRef={ref} />)
  const document = await capture(ref)
  expect(document.root.id).toBe(draft.id)
  expect(document.root.name).toBe(draft.name)
  expect(document.assets).toHaveLength(2)
})

test('abrir em StrictMode não marca uma revisão como editada', async () => {
  const source = await regional()
  const changes: string[] = []
  const ref = createRef<PintaHandle>()
  render(
    <StrictMode>
      <PintaLesson
        initialDocument={source.json}
        handleRef={ref}
        onDocumentChange={() => changes.push('changed')}
      />
    </StrictMode>,
  )
  await capture(ref)
  expect(changes).toEqual([])
})

test('captura não confirma uma gravação que falhou', async () => {
  const asset = createPixelSpriteAsset({ name: 'desenho', frameSize: 16 })
  const persistence = {
    ...createMemoryPersistence([asset]),
    persistAssets: async () => {
      throw Error('sem espaço')
    },
  }
  const ref = createRef<PintaHandle>()
  render(<PintaLesson initialAsset={asset} persistence={persistence} handleRef={ref} />)
  await capture(ref)
  await act(async () => {
    expect(ref.current!.replaceAsset({ ...asset, name: 'edicao' })).toBe(true)
  })
  let result: unknown
  await act(async () => {
    result = await ref.current!.captureDocument()
  })
  expect(result).toBeNull()
  expect(ref.current!.getAsset().name).toBe('edicao')
  const recovery = await ref.current!.captureUnsavedDocument()
  expect(recovery?.root.name).toBe('edicao')
  expect((await persistence.listAllAssets())[0]?.name).toBe('desenho')
})

test('troca de raiz em outra instância nunca envia um desenho diferente da tela', async () => {
  const source = await regional()
  const persistence = createWorkshopPintaPersistence({
    namespace: 'lesson:root-change',
    lessonDocument: true,
  })
  const ref = createRef<PintaHandle>()
  render(<PintaLesson initialDocument={source.json} persistence={persistence} handleRef={ref} />)
  await capture(ref)
  const other = createWorkshopPintaPersistence({
    namespace: 'lesson:root-change',
    lessonDocument: true,
  })
  const base = await other.lessonDocument!.capture()
  if (!base) throw Error('Base esperada')
  const replacement = createPixelSpriteAsset({ name: 'outra-raiz', frameSize: 16 })
  await other.lessonDocument!.replace({ rootId: replacement.id, assets: [replacement] }, base.basis)
  let result: unknown
  await act(async () => {
    result = await ref.current!.captureDocument()
  })
  expect(result).toBeNull()
  const recovery = await ref.current!.captureUnsavedDocument()
  expect(recovery?.root).toEqual(source.root)
  expect(recovery?.assets.find((asset) => asset.id === source.dependency.id)).toEqual(
    source.dependency,
  )
})

test('arquivo de recuperação regional guarda a edição viva e a peça observada antes da mudança de outra aba', async () => {
  const source = await regional()
  const persistence = createWorkshopPintaPersistence({
    namespace: 'lesson:live-file',
    lessonDocument: true,
  })
  const ref = createRef<PintaHandle>()
  render(<PintaLesson initialDocument={source.json} persistence={persistence} handleRef={ref} />)
  await capture(ref)
  const dependency = await persistence.loadAssetById(source.dependency.id)
  if (!dependency || dependency.kind !== 'tileset') throw Error('Folha esperada')
  const changed = structuredClone(dependency)
  changed.tiles[0]!.data[0] = changed.tiles[0]!.data[0] === 0 ? 1 : 0
  await persistence.persistAsset(changed)
  fireEvent.change(screen.getByLabelText(COPY.scene.nivelDasFerramentas), {
    target: { value: 'advanced' },
  })
  const button = await screen.findByRole('button', { name: COPY.automap.seed })
  await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
  fireEvent.click(button)
  let confirmed: unknown
  await act(async () => {
    confirmed = await ref.current!.captureDocument()
  })
  expect(confirmed).toBeNull()
  const recovery = await ref.current!.captureUnsavedDocument()
  expect(recovery).not.toBeNull()
  if (!recovery || recovery.root.kind !== 'tilemap' || !isPintaAuthoredMap(recovery.root))
    throw Error('Regras esperadas no arquivo de recuperação')
  expect(recovery.root.automapping.seed).not.toBe(source.root.automapping.seed)
  expect(recovery.assets.find((asset) => asset.id === source.dependency.id)).toEqual(
    source.dependency,
  )
  const read = await readPintaLessonDocument(recovery.json)
  expect(read.ok).toBe(true)
  const portable = await workshopAssetBundleToJson(recovery.root, recovery.assets)
  if (!portable.ok) throw Error(portable.reason)
  const reopened = await readPintaWorkshopBackup(portable.json)
  expect(reopened.warnings).toEqual([])
  expect(reopened.assets).toEqual([...recovery.assets])
  expect(structuredClone(await persistence.loadAssetById(source.dependency.id))).toEqual(
    structuredClone(changed),
  )
  const persisted = await persistence.lessonDocument!.capture()
  expect(persisted?.assets).toHaveLength(2)
  if (!persisted || persisted.root.kind !== 'tilemap' || !isPintaAuthoredMap(persisted.root))
    throw Error('Raiz anterior esperada')
  expect(persisted.root.automapping.seed).toBe(source.root.automapping.seed)
})

test('editar as regras regionais confirma o documento e avisa uma única vez', async () => {
  const source = await regional()
  const persistence = createWorkshopPintaPersistence({
    namespace: 'lesson:successive-edits',
    lessonDocument: true,
  })
  const ref = createRef<PintaHandle>()
  const changes: string[] = []
  render(
    <PintaLesson
      initialDocument={source.json}
      persistence={persistence}
      handleRef={ref}
      onDocumentChange={() => {
        changes.push('saved')
      }}
    />,
  )
  await capture(ref)
  fireEvent.change(screen.getByLabelText(COPY.scene.nivelDasFerramentas), {
    target: { value: 'advanced' },
  })
  const button = await screen.findByRole('button', { name: COPY.automap.seed })
  await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
  fireEvent.click(button)
  const result = await capture(ref)
  expect(result.root.kind).toBe('tilemap')
  if (result.root.kind !== 'tilemap') throw Error('Mapa esperado')
  expect(isPintaAuthoredMap(result.root)).toBe(true)
  if (!isPintaAuthoredMap(result.root)) throw Error('Regras esperadas')
  expect(typeof result.root.automapping.seed).toBe('number')
  expect(result.root.automapping.seed).not.toBe(source.root.automapping.seed)
  await waitFor(() => expect(changes).toEqual(['saved']))
  expect(structuredClone(result.assets.find((asset) => asset.id === source.dependency.id))).toEqual(
    source.dependency,
  )
  fireEvent.click(button)
  const next = await capture(ref)
  if (next.root.kind !== 'tilemap' || !isPintaAuthoredMap(next.root))
    throw Error('Regras esperadas')
  expect(next.root.automapping.seed).not.toBe(result.root.automapping.seed)
  await waitFor(() => expect(changes).toEqual(['saved', 'saved']))
})

for (const name of ['pinta-nativo-9-projecao.json.gz', 'pinta-nativo-9-projecao-livro.json.gz']) {
  test('o editor da aula reabre a projeção congelada inteira: ' + name, async () => {
    const gallery = await readPintaWorkshopBackup(
      gunzipSync(
        readFileSync(
          new URL('../export/__fixtures__/pinta-nativo-9-livro.json.gz', import.meta.url),
        ),
      ).toString('utf8'),
    )
    const sheet = gallery.assets[0]
    if (!sheet) throw Error('Folha esperada')
    const encoded = JSON.parse(
      gunzipSync(readFileSync(new URL('../export/__fixtures__/' + name, import.meta.url))).toString(
        'utf8',
      ),
    )
    const root = decodeWorkshopProjectedMap(encoded.assets[0])
    if (!root) throw Error('Projeção esperada')
    const written = await writePintaLessonDocument(root, [sheet])
    if (!written.ok) throw Error(written.reason)
    const ref = createRef<PintaHandle>()
    render(<PintaLesson initialDocument={written.json} handleRef={ref} />)
    const document = await capture(ref)
    expect(document.root).toEqual(root)
    expect(document.assets.find((asset) => asset.id === sheet.id)).toEqual(sheet)
  })
}

test('substituir o legado mantém a base local da edição e confirma no mesmo desenho', async () => {
  const asset = createPixelSpriteAsset({ name: 'desenho', frameSize: 16 })
  const persistence = createPintaPersistence({ namespace: 'lesson:legacy-replace' })
  const ref = createRef<PintaHandle>()
  render(<PintaLesson initialAsset={asset} persistence={persistence} handleRef={ref} />)
  await capture(ref)
  await act(async () => {
    expect(ref.current!.replaceAsset({ ...asset, name: 'substituido' })).toBe(true)
  })
  const document = await capture(ref)
  expect(document.root.id).toBe(asset.id)
  expect(document.root.name).toBe('substituido')
  expect((await persistence.listAllAssets()).map((item) => item.id)).toEqual([asset.id])
})
