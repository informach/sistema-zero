import { expect, test } from 'bun:test'
import { LessonDraftSession } from '../../packages/admin/src/lib/lesson-draft-session'
import { PintaLessonModelCapture } from '../../packages/admin/src/lib/pinta-lesson-model-capture'
import type { LessonDraft } from '../../packages/core/src/learning'
import {
  createPintaLessonModelUploader,
  pintaLessonModelFixture,
} from '../../packages/member-shell/tests/fixtures/pinta-lesson-model'
import { PintaLessonModelSourceService } from '../../packages/members/src/application/learning/pinta-lesson-model-source.service'
import { readDraft } from '../../packages/members/tests/draft-authoring-helpers'
import { galleryLesson } from '../../packages/members/tests/fakes/gallery-lesson'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '../../packages/pinta/src/assets/lesson'
import { automapFixture } from '../../packages/pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../packages/pinta/src/tiles/regionMap'

const { preparePintaLessonModelCommand } = await import(
  '../../packages/member-shell/src/routes/pinta-lesson-model-upload'
)

async function captureFixture() {
  let reader: PintaLessonModelSourceService | undefined
  const env = galleryLesson('pinta', {
    pintaLessonModelSource: {
      load: (...args) => {
        if (!reader) throw Error('Reader not ready')
        return reader.load(...args)
      },
    },
  })
  const block = env.courses.blocks.find((item) => item.id === env.blockId)
  if (!block) throw Error('Missing block fixture')
  block.content = { kind: 'pinta', initialAsset: null }
  const f = await pintaLessonModelFixture({ lessonId: env.lessonId })
  reader = new PintaLessonModelSourceService({ storageBaseURL: f.base, allowLoopbackHttp: true })
  const recoveries: unknown[] = [],
    commands: unknown[] = []
  const session = new LessonDraftSession({
    read: () => readDraft(env.app, env.lessonId),
    readLocal: async () => null,
    writeLocal: async (value) => {
      recoveries.push(structuredClone(value))
    },
    archiveLocal: async () => {},
    send: async (command, signal) => {
      commands.push(structuredClone(command))
      const body =
        command.change.type === 'pinta-model'
          ? await preparePintaLessonModelCommand(
              command,
              async (key) => {
                f.signed.push(key)
                return new URL(key, f.base).href + '?get=signed'
              },
              signal,
            )
          : command
      const response = await env.app.handle(
        new Request('http://localhost/members/admin/lessons/' + env.lessonId + '/draft', {
          method: 'PATCH',
          signal,
          headers: {
            'content-type': 'application/json',
            'x-auth-user-id': f.userId,
            'x-auth-user-role': 'admin',
            'x-auth-user-status': 'active',
          },
          body: JSON.stringify(body),
        }),
      )
      const result = await response.json()
      if (response.status !== 200)
        throw Object.assign(Error('Draft refused: ' + response.status), {
          status: response.status,
          code: result.error?.code,
        })
      return result as Pick<LessonDraft, 'revision' | 'updatedAt'>
    },
  })
  await session.load()
  let json = f.json,
    current = true,
    tools = ['pencil']
  const snapshot = async () => {
    const document = await readPintaLessonDocument(json)
    if (!document.ok) throw Error(document.reason)
    return { json, root: document.root, assets: document.assets }
  }
  const capture = new PintaLessonModelCapture({
    blockId: env.blockId,
    session,
    uploader: createPintaLessonModelUploader(f),
    assertCurrent() {
      if (!current) throw Error('opening-retired')
    },
    captureDocument: snapshot,
    captureUnsavedDocument: snapshot,
    captureControls() {
      const block = session
        .getSnapshot()
        .draft?.document.blocks.find((item) => item.id === env.blockId)
      if (!block) throw Error('Missing current block')
      return session.enqueue(
        {
          type: 'block',
          block: { ...block, content: { ...block.content, allowTools: [...tools] } },
        },
        true,
      )
    },
  })
  return {
    ...f,
    env,
    session,
    capture,
    recoveries,
    commands,
    setJSON(value: string) {
      json = value
    },
    setTools(value: string[]) {
      tools = value
    },
    retire() {
      current = false
      capture.retire()
    },
    async closeCapture() {
      capture.retire()
      await session.dispose()
      f.close()
    },
  }
}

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
