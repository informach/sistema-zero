import { beforeEach, expect, test } from 'bun:test'
import { act, render, screen, waitFor } from '@testing-library/react'
import { createRef, StrictMode } from 'react'
import { readPintaLessonDocument, writePintaLessonDocument } from '../assets/lesson'
import { COPY } from '../core/copy'
import { createPixelSpriteAsset } from '../core/project'
import { createMemoryPersistence } from '../state/memoryPersistence'
import { createWorkshopPintaPersistence } from '../state/workshopPersistence'
import { automapFixture } from '../testing/automapFixture'
import { clearIdbMock } from '../testing/idbMock'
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
  const result: { document: Awaited<ReturnType<PintaHandle['captureDocument']>> } = { document: null }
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
})
