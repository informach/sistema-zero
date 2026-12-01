import { expect, test } from 'bun:test'
import { pintaLessonModelKey } from '@sistemazero/core/learning/pinta-lesson-model'
import { readPintaLessonDocument } from '@sistemazero/pinta/assets/lesson'
import type { PintaHandle } from '@sistemazero/pinta/lesson'
import { act, render, screen } from '@testing-library/react'
import { createCt03CloudFixture } from '../../../scripts/qa/ct03-cloud-fixture'
import { PintaEmbed } from '../../admin/src/components/pinta/pinta-embed'
import { COPY } from '../src/core/copy'

for (const missing of [false, true])
  test(missing
    ? 'prévia sem arquivo preserva a referência e não cria um desenho vazio'
    : 'embed real do Admin abre o modelo inteiro com raiz, regiões, regras e peças', async () => {
    const f = await createCt03CloudFixture({ teacherModel: true }),
      previousFetch = globalThis.fetch
    if (!f.model) throw Error('Missing model fixture')
    const handle: { current: PintaHandle | null } = { current: null }
    let documentChanges = 0
    globalThis.fetch = new Proxy(previousFetch, {
      apply: (_target, _receiver, args) => f.request(args[0], args[1]),
    })
    if (missing) f.files.delete(pintaLessonModelKey(f.model.sha256))
    let mounted: ReturnType<typeof render> | null = null
    try {
      mounted = render(
        <PintaEmbed
          initialModel={f.model}
          modelURL={
            '/api/members/lessons/' + f.env.lessonId + '/blocks/' + f.env.blockId + '/pinta-model'
          }
          handleRef={handle}
          onDocumentChange={() => {
            documentChanges++
          }}
        />,
      )
      if (missing) {
        expect(
          (
            await screen.findByText(
              'Não consegui abrir o modelo completo. Seus dados foram mantidos.',
            )
          ).textContent,
        ).toContain('modelo completo')
        expect(handle.current).toBeNull()
        expect(screen.queryByLabelText(COPY.scene.nivelDasFerramentas)).toBeNull()
      } else {
        await screen.findByLabelText(COPY.scene.nivelDasFerramentas, {}, { timeout: 15000 })
        const captured = await handle.current?.captureDocument()
        if (!captured) throw Error('Missing native preview document')
        const document = await readPintaLessonDocument(captured.json)
        if (!document.ok) throw Error(document.reason)
        expect(document.root).toEqual(f.file.document.root)
        expect(document.assets).toEqual(f.file.document.assets)
        await act(async () => {})
        const before = documentChanges
        await act(async () => {
          expect(await handle.current?.captureDocument()).not.toBeNull()
        })
        expect(documentChanges).toBe(before)
      }
    } finally {
      await act(async () => mounted?.unmount())
      globalThis.fetch = previousFetch
      f.close()
    }
  }, 30000)
