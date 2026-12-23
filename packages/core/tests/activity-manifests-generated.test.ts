import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { destinoDaMissaoSaber, MATERIAL_COMUM } from '../../../scripts/missao-saber/destinos'
import { ActivityManifestSchema, activityManifestEntries } from '../src/activity-manifests'
import { createMissaoSaberManifestFiles } from '../src/activity-manifests/pilot'

test('three library files and nine individual files match the real schemas and the curated catalog', async () => {
  const files = createMissaoSaberManifestFiles()
  expect(files).toHaveLength(12)
  expect(files.filter((file) => file.manifest.kind === 'library')).toHaveLength(3)
  expect(files.filter((file) => file.manifest.kind === 'activity')).toHaveLength(9)
  for (const file of files) {
    const text = await readFile(destinoDaMissaoSaber(MATERIAL_COMUM, file.path), 'utf8')
    expect(JSON.parse(text)).toEqual(file.manifest)
    const parsed = ActivityManifestSchema.parse(JSON.parse(text))
    expect(parsed).toEqual(file.manifest)
    expect(text).not.toMatch(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/i)
    expect(activityManifestEntries(parsed)).toHaveLength(parsed.kind === 'library' ? 3 : 1)
  }
})
