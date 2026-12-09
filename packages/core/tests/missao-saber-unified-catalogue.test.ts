import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { readMissaoSaberSnapshot } from '../../../scripts/missao-saber/files'
import { createPedagogicalReviewQueue } from '../../../scripts/missao-saber/generate-review-queue'
import { createMissaoSaberManifestFiles } from '../src/activity-manifests/pilot'
import { createMissaoSaberConversionBundle } from '../src/missao-saber/converter'

test('os nove recortes são os mesmos itens nas bibliotecas canônicas, sem três bibliotecas extras', async () => {
  const unified = createMissaoSaberConversionBundle(await readMissaoSaberSnapshot())
  const compatibility = createMissaoSaberManifestFiles()
  const originalEntries = compatibility.flatMap((file) =>
    file.manifest.kind === 'activity' ? [file.manifest] : [],
  )
  expect(originalEntries).toHaveLength(9)
  for (const original of originalEntries) {
    const matching = unified.files.filter(
      (file) =>
        file.manifest.kind === 'library' &&
        file.manifest.activities.some(
          (entry) =>
            entry.sourceNamespace === original.sourceNamespace && entry.key === original.key,
        ),
    )
    expect(matching).toHaveLength(1)
    const manifest = matching[0]!.manifest
    if (manifest.kind !== 'library') throw new Error('Biblioteca esperada.')
    expect(manifest.key).toBe(`missao-saber-acervo-${original.content.record?.ageBand}`)
    const entry = manifest.activities.find(
      (entry) => entry.sourceNamespace === original.sourceNamespace && entry.key === original.key,
    )!
    expect(entry.content).toEqual(original.content)
    expect(entry.contentVersion).toBe(original.contentVersion)
  }
  for (const file of compatibility) {
    if (file.manifest.kind !== 'library') continue
    const canonical = unified.files.find(
      (part) => part.manifest.key === file.manifest.key,
    )!.manifest
    if (canonical.kind !== 'library') throw new Error('Biblioteca esperada.')
    expect(file.manifest.sourceNamespace).toBe(canonical.sourceNamespace)
    expect(file.manifest.library).toEqual(canonical.library)
  }
})

test('o inventário distingue quatro propostas do restante pendente e conserva os bancos reservados', async () => {
  const queue = await createPedagogicalReviewQueue()
  const stored = JSON.parse(
    await readFile(
      new URL(
        '../../../docs/aulas-interativas/manifestos-bibliotecas/expansao-missao-saber/revisao-pedagogica.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  expect(stored).toEqual(queue)
  expect(queue.counts).toEqual({
    activities: 896,
    libraries: 16,
    proposed: 4,
    reviewed: 0,
    pending: 892,
    reserved: 28,
  })
  expect(
    queue.activities.filter((row) => row.reserved).every((row) => row.reviewState === 'pending'),
  ).toBe(true)
  expect(
    queue.activities
      .filter((row) => row.reviewState === 'proposed')
      .every((row) =>
        row.classifications.every(
          (value) => value.ageBand === 'explorador' && value.topic === 'Padrões de repetição',
        ),
      ),
  ).toBe(true)
})
