import { expect, test } from 'bun:test'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { isPintaLessonDelivery } from '../../../packages/core/src/learning'
import { LessonCopyProvider } from '../../../packages/member-shell/src/components/lesson-copy-context'
import { LessonPlayerProvider } from '../../../packages/member-shell/src/components/lesson-player-context'
import { PintaBlockView } from '../../../packages/member-shell/src/components/pinta/pinta-block'
import { createMemorySyncedMarks } from '../../../packages/member-shell/src/lib/creations-sync'
import { KIDS_LESSON_COPY } from '../../../packages/member-shell/src/lib/lesson-copy-kids'
import { createLessonDraftCloud } from '../../../packages/member-shell/src/lib/lesson-draft-transport'
import { decodePintaLessonSeed } from '../../../packages/member-shell/src/lib/pinta-lesson-document'
import { COPY } from '../../../packages/pinta/src/core/copy'
import { createWorkshopPintaPersistence } from '../../../packages/pinta/src/state/workshopPersistence'
import { clearIdbMock } from '../../../packages/pinta/src/testing/idbMock'
import { isPintaAuthoredMap } from '../../../packages/pinta/src/tiles/automapping/model'
import { createCt03CloudFixture } from '../../../scripts/qa/ct03-cloud-fixture'

test('bloco real edita, guarda, entrega cópia imutável e reabre a continuação em contexto vazio', async () => {
  const f = await createCt03CloudFixture({ teacherModel: true })
  const previousFetch = globalThis.fetch
  globalThis.fetch = new Proxy(previousFetch, {
    apply: (_target, _receiver, args) => f.request(args[0], args[1]),
  })
  const cloud = () =>
    createLessonDraftCloud({
      viewerId: f.user.id,
      audience: 'kids',
      fetch: f.request,
      marks: { pinta: createMemorySyncedMarks() },
    })
  let account = cloud()
  let mounted: ReturnType<typeof render> | null = null
  const mount = () =>
    render(
      <LessonCopyProvider value={KIDS_LESSON_COPY}>
        <LessonPlayerProvider
          value={{
            lessonId: f.env.lessonId,
            courseSlug: f.env.course.slug,
            viewerId: f.user.id,
            viewerWatermark: null,
            initialPositionSeconds: null,
            lessonDrafts: account,
          }}
        >
          <PintaBlockView
            blockId={f.env.blockId}
            blockRevision={f.env.revision}
            content={{ kind: 'pinta', initialAsset: f.model }}
            pintaState={null}
          />
        </LessonPlayerProvider>
      </LessonCopyProvider>,
    )
  const save = async () => {
    await act(async () => {
      await account.withSavedDrafts(f.env.lessonId, async () => {})
      await account.pinta.confirm(f.env.blockId, 15_000)
    })
  }
  const stored = async () => {
    const remote = await account.pinta.peek(f.env.blockId)
    if (!remote) throw Error('Missing confirmed account document')
    return { document: await decodePintaLessonSeed(await remote.load()), revision: remote.revision }
  }
  try {
    mounted = mount()
    await screen.findByLabelText(COPY.scene.nivelDasFerramentas, {}, { timeout: 15_000 })
    fireEvent.change(screen.getByLabelText(COPY.scene.nivelDasFerramentas), {
      target: { value: 'advanced' },
    })
    const seed = await screen.findByRole('button', { name: COPY.automap.seed })
    await waitFor(() => expect(seed.hasAttribute('disabled')).toBe(false))
    fireEvent.click(seed)
    await save()
    expect(f.requests.filter((request) => request.path.endsWith('/pinta-model'))).toHaveLength(2) // BFF and authorized Members metadata; one model read.
    const edited = await stored()
    if (edited.document.root.kind !== 'tilemap' || !isPintaAuthoredMap(edited.document.root))
      throw Error('Missing authored rule book')
    expect(edited.document.root.automapping.seed).not.toBe(f.root.automapping.seed)
    expect(edited.document.assets.find((asset) => asset.id === f.sheet.id)).toEqual(f.sheet)

    fireEvent.click(
      screen.getByRole('button', { name: KIDS_LESSON_COPY.pinta.enviar, exact: true }),
    )
    fireEvent.click(await screen.findByRole('button', { name: 'Enviar', exact: true }))
    await waitFor(
      async () => {
        expect(await f.env.studioSubmissions.getOne(f.user.id, f.env.blockId)).not.toBeNull()
      },
      { timeout: 15_000 },
    )
    const sent = await f.env.studioSubmissions.getOne(f.user.id, f.env.blockId)
    if (!isPintaLessonDelivery(sent?.project)) throw Error('Missing immutable delivery reference')
    const frozenKey = sent.project.source.storageKey,
      frozen = f.files.get(frozenKey)
    if (!frozen) throw Error('Missing frozen file')
    const frozenBytes = new Uint8Array(frozen)
    expect(f.deliveryBodies).toHaveLength(1)
    expect(Object.keys(f.deliveryBodies[0] ?? {}).sort()).toEqual([
      'requestId',
      'revision',
      'sourceRevision',
    ])

    fireEvent.click(screen.getByRole('button', { name: COPY.automap.seed }))
    await save()
    const continued = await stored()
    expect(continued.document.json).not.toBe(edited.document.json)
    expect(f.files.get(frozenKey)).toEqual(frozenBytes)

    await act(async () => {
      mounted?.unmount()
      mounted = null
      await account.dispose()
    })
    clearIdbMock()
    account = cloud()
    mounted = mount()
    await screen.findByLabelText(COPY.scene.nivelDasFerramentas, {}, { timeout: 15_000 })
    const local = createWorkshopPintaPersistence({
      namespace: 'aula-' + f.env.blockId + '-' + f.user.id,
      lessonDocument: true,
    })
    const opened = await local.lessonDocument?.capture()
    expect(structuredClone(opened?.root)).toEqual(continued.document.root)
    expect(structuredClone(opened?.assets)).toEqual(continued.document.assets)
    expect((await stored()).revision).toBe(continued.revision)
    expect(f.requests.filter((request) => request.path.endsWith('/pinta-model'))).toHaveLength(2) // The account draft wins on reopening; no teacher download.
    expect(f.files.get(frozenKey)).toEqual(frozenBytes)
  } finally {
    await act(async () => {
      mounted?.unmount()
      await account.dispose()
    })
    globalThis.fetch = previousFetch
    f.close()
  }
}, 60_000)
