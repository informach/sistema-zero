import { expect, test } from 'bun:test'
import { readDraft } from '../../packages/members/tests/draft-authoring-helpers'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '../../packages/pinta/src/assets/lesson'
import { automapFixture } from '../../packages/pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../packages/pinta/src/tiles/regionMap'
import { createPintaCaptureFixture as captureFixture } from './ct03-model-capture-fixture'

test('captura completa usa a fila e a rota reais, preserva controles alterados durante o upload e salva só a referência', async () => {
  const f = await captureFixture()
  let entered: () => void = () => {},
    release: () => void = () => {}
  const started = new Promise<void>((resolve) => {
      entered = resolve
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve
    })
  f.setGate(async () => {
    entered()
    await gate
  })
  try {
    const saving = f.capture.flush()
    await started
    f.setTools(['pencil', 'fill'])
    f.capture.changed()
    release()
    await saving
    const accepted = await readDraft(f.env.app, f.env.lessonId),
      block = accepted.document.blocks.find((item) => item.id === f.env.blockId)
    expect(block?.content.allowTools).toEqual(['pencil', 'fill'])
    expect(block?.content.initialAsset).toMatchObject({
      kind: 'pinta-lesson-model',
      root: f.input.root,
    })
    expect(f.capture.getSnapshot()).toEqual({ status: 'saved', error: '' })
    expect(JSON.stringify(f.commands)).not.toContain('get=signed')
    expect(JSON.stringify(f.recoveries)).not.toContain('get=signed')
    expect(f.created).toHaveLength(1)
  } finally {
    release()
    await f.closeCapture()
  }
})

test('peça alterada com raiz igual durante o envio exige nova captura e chega inteira ao modelo definitivo', async () => {
  const f = await captureFixture(),
    { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book },
    first = await writePintaLessonDocument(root, [sheet]),
    edited = structuredClone(sheet)
  const tile = edited.tiles[0]
  if (!tile) throw Error('Missing tile fixture')
  tile.data[0] = 42
  const second = await writePintaLessonDocument(root, [edited])
  if (!first.ok || !second.ok) throw Error('Missing complete regional fixture')
  let entered: () => void = () => {},
    release: () => void = () => {}
  const started = new Promise<void>((resolve) => {
      entered = resolve
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve
    })
  f.setGate(async () => {
    entered()
    await gate
  })
  f.setJSON(first.json)
  try {
    const saving = f.capture.flush()
    await started
    f.setJSON(second.json)
    f.capture.changed()
    release()
    await saving
    const accepted = await readDraft(f.env.app, f.env.lessonId),
      model = accepted.document.blocks.find((item) => item.id === f.env.blockId)?.content
        .initialAsset
    expect(model).toMatchObject({
      kind: 'pinta-lesson-model',
      root: { id: second.document.root.id },
      contentFingerprint: await pintaLessonDocumentFingerprint(second.document),
    })
    expect(f.created).toHaveLength(2)
    expect(first.document.root).toEqual(second.document.root)
    expect(f.capture.getSnapshot().status).toBe('saved')
  } finally {
    release()
    await f.closeCapture()
  }
})

test('abertura aposentada não envia PUT nem recebe um comando tardio; download usa o envelope completo', async () => {
  const f = await captureFixture()
  let entered: () => void = () => {},
    release: () => void = () => {}
  const started = new Promise<void>((resolve) => {
      entered = resolve
    }),
    gate = new Promise<void>((resolve) => {
      release = resolve
    })
  f.setGate(async () => {
    entered()
    await gate
  })
  try {
    const portable = await f.capture.portable()
    expect((await readPintaLessonDocument(portable.json)).ok).toBe(true)
    const saving = f.capture.flush()
    await started
    f.retire()
    await expect(saving).rejects.toThrow()
    expect(f.commands).toEqual([])
    expect(f.files.size).toBe(0)
  } finally {
    release()
    await f.closeCapture()
  }
})

test('nome de uma peça é guardado mesmo com a mesma impressão de progresso e a raiz intacta', async () => {
  const f = await captureFixture(),
    { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book },
    first = await writePintaLessonDocument(root, [sheet])
  const renamed = { ...sheet, name: sheet.name + '-renomeada' },
    second = await writePintaLessonDocument(root, [renamed])
  if (!first.ok || !second.ok) throw Error('Missing whole fixture')
  try {
    expect(await pintaLessonDocumentFingerprint(first.document)).toBe(
      await pintaLessonDocumentFingerprint(second.document),
    )
    f.setJSON(first.json)
    await f.capture.flush()
    const before = (await readDraft(f.env.app, f.env.lessonId)).document.blocks.find(
      (item) => item.id === f.env.blockId,
    )?.content.initialAsset
    f.setJSON(second.json)
    f.capture.changed()
    await f.capture.flush()
    const after = (await readDraft(f.env.app, f.env.lessonId)).document.blocks.find(
      (item) => item.id === f.env.blockId,
    )?.content.initialAsset
    expect(after).not.toEqual(before)
    expect(f.created).toHaveLength(2)
    expect(first.document.root).toEqual(second.document.root)
  } finally {
    await f.closeCapture()
  }
})
