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

test('o inventário conserva 896 revisões editoriais e os 28 bancos com 336 questões', async () => {
  const queue = await createPedagogicalReviewQueue()
  const stored = JSON.parse(
    await readFile(
      new URL(
        '../../../docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber/revisao-pedagogica.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  expect(stored).toEqual(queue)
  expect(queue.schemaVersion).toBe(2)
  expect(queue.validation).toContain('Não houve validação empírica com aprendizes')
  expect(queue.counts).toMatchObject({
    activities: 896,
    libraries: 16,
    proposed: 0,
    reviewed: 896,
    pending: 0,
    reserved: 28,
    questionsReviewed: 336,
  })
  expect(queue.counts.bnccMapped + queue.counts.bnccWithoutDirectMatch).toBe(896)
  expect(
    queue.activities.every(
      (row) =>
        row.reviewState === 'reviewed' &&
        row.classifications.length > 0 &&
        row.classifications.every((value) => value.status === 'reviewed'),
    ),
  ).toBe(true)
  const banks = queue.activities.filter((row) => row.reserved)
  expect(banks).toHaveLength(28)
  expect(banks.reduce((total, row) => total + (row.questionReviews?.length ?? 0), 0)).toBe(336)
  for (const bank of banks) {
    expect(bank.file.startsWith('acervo/avaliacoes-reservadas/')).toBe(true)
    expect(bank.questionReviews).toHaveLength(12)
  }
  for (const row of queue.activities) {
    expect(row.reviewedContentSha256).toMatch(/^[a-f0-9]{64}$/)
    expect(row.bnccNote.length).toBeGreaterThanOrEqual(10)
    expect(row.bncc.every((link) => link.coverage === 'partial')).toBe(true)
  }
})
