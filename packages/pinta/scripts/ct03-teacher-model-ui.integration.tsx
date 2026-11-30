import '../src/testing/idbMock'
import { expect, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { createPintaCaptureFixture } from '../../../scripts/qa/ct03-model-capture-fixture'
import {
  PintaLessonAuthoring,
  type PintaLessonAuthoringHandle,
} from '../../admin/src/components/pinta/pinta-lesson-authoring'
import { type BlockForm, EMPTY_BLOCK } from '../../admin/src/lib/lesson-block-form'
import { LessonFormBufferSlot } from '../../admin/src/lib/lesson-form-buffer'
import { PintaLessonModelSchema } from '../../core/src/learning/pinta-lesson-model'
import { readDraft } from '../../members/tests/draft-authoring-helpers'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '../src/assets/lesson'
import { COPY } from '../src/core/copy'
import { createWorkshopPintaPersistence } from '../src/state/workshopPersistence'
import { automapFixture } from '../src/testing/automapFixture'
import { isPintaAuthoredMap } from '../src/tiles/automapping/model'
import { prepareMapRegions } from '../src/tiles/regionMap'

const { createPintaLessonModelPreviewRoute } = await import(
  '../../member-shell/src/routes/pinta-lesson-model-upload'
)

async function mapDocument() {
  const { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const root = { ...prepared.map, schema: 9 as const, automapping: book },
    file = await writePintaLessonDocument(root, [sheet])
  if (!file.ok) throw Error(file.reason)
  return { file, root, sheet }
}
async function harness() {
  const f = await createPintaCaptureFixture(),
    previousFetch = globalThis.fetch,
    origin = 'https://ct03-private.test'
  const preview = createPintaLessonModelPreviewRoute({
    async read() {
      return { status: 200, body: await readDraft(f.env.app, f.env.lessonId) }
    },
    async sign(key) {
      f.signed.push(key)
      return origin + '/private/' + key + '?get=signed'
    },
  })
  globalThis.fetch = new Proxy(previousFetch, {
    apply: async (_target, _receiver, args) => {
      const input = args[0],
        init = args[1],
        value = String(input),
        url = new URL(value, 'https://admin.test')
      if (url.origin === origin)
        return previousFetch(new URL(url.pathname + url.search, new URL(f.base).origin), init)
      if (url.pathname === '/api/members/lessons/' + f.env.lessonId + '/draft/pinta-model') {
        const request = new Request(url, init)
        if (request.method === 'GET') return preview.GET(request, f.context)
        if (request.method !== 'PUT' && request.method !== 'POST')
          return new Response(null, { status: 405 })
        const response = await f.routes[request.method](request, f.context)
        const body = await response.json()
        if (response.status === 200 && request.method === 'PUT')
          body.uploadUrl = body.uploadUrl.replace(new URL(f.base).origin, origin)
        return Response.json(body, {
          status: response.status,
          headers: { 'cache-control': 'private, no-store' },
        })
      }
      return previousFetch(input, init)
    },
  })
  const slot = new LessonFormBufferSlot<BlockForm>(() => f.session.canEdit())
  let opening = slot.open(f.env.blockId, { ...EMPTY_BLOCK, kind: 'pinta' }),
    owner: object = {}
  const captureRef: { current: PintaLessonAuthoringHandle | null } = { current: null }
  const element = (seed: unknown) => (
    <StrictMode>
      <PintaLessonAuthoring
        authorId={f.userId}
        lessonId={f.env.lessonId}
        blockId={f.env.blockId}
        opening={opening}
        editorOwner={owner}
        seed={seed}
        session={f.session}
        captureRef={captureRef}
        assertCurrent={() => {
          if (slot.getCurrent() !== opening || !opening.isCurrent()) throw Error('opening-changed')
        }}
        captureControls={f.captureControls}
      />
    </StrictMode>
  )
  return {
    ...f,
    captureRef,
    slot,
    element,
    renew() {
      slot.close(opening)
      opening = slot.open(f.env.blockId, { ...EMPTY_BLOCK, kind: 'pinta' })
      owner = {}
    },
    async close() {
      globalThis.fetch = previousFetch
      slot.close(opening)
      await f.closeCapture()
    },
  }
}
async function readyMap() {
  await screen.findByLabelText(COPY.scene.nivelDasFerramentas, {}, { timeout: 15000 })
  fireEvent.change(screen.getByLabelText(COPY.scene.nivelDasFerramentas), {
    target: { value: 'advanced' },
  })
  const button = await screen.findByRole('button', { name: COPY.automap.seed })
  await waitFor(() => expect(button.hasAttribute('disabled')).toBe(false))
  return button
}

test('formulário real em StrictMode edita e guarda documento regional pela fila e servidor reais', async () => {
  const f = await harness(),
    doc = await mapDocument()
  let mounted: ReturnType<typeof render> | null = null,
    entered: () => void = () => {},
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
    mounted = render(f.element(doc.file.json))
    const button = await readyMap()
    fireEvent.click(button)
    await act(async () => {
      const capture = f.captureRef.current
      if (!capture) throw Error('Missing form capture')
      const saving = capture.flush()
      await started
      f.setTools(['pencil', 'fill'])
      release()
      await saving
    })
    const draft = await readDraft(f.env.app, f.env.lessonId),
      block = draft.document.blocks.find((item) => item.id === f.env.blockId)
    const model = PintaLessonModelSchema.parse(block?.content.initialAsset)
    expect(block?.content.allowTools).toEqual(['pencil', 'fill'])
    const portable = await f.captureRef.current?.portable()
    if (!portable) throw Error('Missing whole portable document')
    const document = await readPintaLessonDocument(portable.json)
    if (!document.ok || !isPintaAuthoredMap(document.root)) throw Error('Missing rule book')
    expect(document.root.automapping.seed).not.toBe(doc.root.automapping.seed)
    expect(await pintaLessonDocumentFingerprint(document)).toBe(model.contentFingerprint)
    expect(JSON.stringify(f.commands)).not.toContain('"format":"pinta-lesson"')
    expect(JSON.stringify(f.recoveries)).not.toContain('get=signed')
    expect(screen.getByText('Desenho guardado no rascunho.')).toBeDefined()
  } finally {
    release()
    await act(async () => mounted?.unmount())
    await f.close()
  }
}, 45000)

test('sair com upload pendente mantém o desenho local integral e permite continuar ao reabrir', async () => {
  const f = await harness(),
    doc = await mapDocument()
  let mounted: ReturnType<typeof render> | null = null,
    entered: () => void = () => {},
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
    mounted = render(f.element(doc.file.json))
    fireEvent.click(await readyMap())
    const capture = f.captureRef.current
    if (!capture) throw Error('Missing form capture')
    const pending = capture.flush()
    const result = pending.then(
      () => ({ accepted: true }),
      () => ({ accepted: false }),
    )
    await started
    await act(async () => {
      mounted?.unmount()
      mounted = null
    })
    expect(await result).toEqual({ accepted: false })
    release()
    f.renew()
    mounted = render(f.element(doc.file.json))
    await screen.findByText(
      'Há um desenho deste navegador diferente do modelo da aula. Escolha qual continuar.',
      {},
      { timeout: 15000 },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Continuar desenho deste navegador' }))
    await readyMap()
    const local = await f.captureRef.current?.portable()
    if (!local) throw Error('Missing resumed drawing')
    const document = await readPintaLessonDocument(local.json)
    if (!document.ok || !isPintaAuthoredMap(document.root))
      throw Error('Missing complete resumed map')
    expect(document.root.automapping.seed).not.toBe(doc.root.automapping.seed)
    await act(async () => {
      await f.captureRef.current?.flush()
    })
    expect(f.captureRef.current).not.toBeNull()
    expect(
      (await readDraft(f.env.app, f.env.lessonId)).document.blocks.find(
        (item) => item.id === f.env.blockId,
      )?.content.initialAsset,
    ).toMatchObject({ kind: 'pinta-lesson-model' })
  } finally {
    release()
    await act(async () => mounted?.unmount())
    await f.close()
  }
}, 45000)

test('navegação antes do debounce conserva os últimos traços no armazenamento integral local', async () => {
  const f = await harness(),
    doc = await mapDocument()
  let mounted: ReturnType<typeof render> | null = null
  try {
    mounted = render(f.element(doc.file.json))
    fireEvent.click(await readyMap())
    await act(async () => {
      mounted?.unmount()
      mounted = null
    })
    const store = createWorkshopPintaPersistence({
      namespace: 'autoria-pinta-' + f.userId + '-' + f.env.lessonId + '-' + f.env.blockId,
      lessonDocument: true,
    })
    await waitFor(async () => {
      const local = await store.lessonDocument?.capture()
      if (!local || !isPintaAuthoredMap(local.root)) throw Error('Missing locally saved work')
      expect(local.root.automapping.seed).not.toBe(doc.root.automapping.seed)
    })
    expect(f.created).toEqual([])
    expect(f.commands).toEqual([])
    f.renew()
    mounted = render(f.element(doc.file.json))
    await screen.findByText(
      'Há um desenho deste navegador diferente do modelo da aula. Escolha qual continuar.',
      {},
      { timeout: 15000 },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Continuar desenho deste navegador' }))
    await readyMap()
    const portable = await f.captureRef.current?.portable()
    if (!portable) throw Error('Missing recovered whole file')
    const document = await readPintaLessonDocument(portable.json)
    if (!document.ok || !isPintaAuthoredMap(document.root)) throw Error('Missing recovered map')
    expect(document.root.automapping.seed).not.toBe(doc.root.automapping.seed)
  } finally {
    await act(async () => mounted?.unmount())
    await f.close()
  }
}, 45000)
