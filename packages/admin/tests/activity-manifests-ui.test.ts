import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'
import {
  ACTIVITY_MANIFEST_MAX_BYTES,
  ActivityManifestSchema,
} from '@sistemazero/core/activity-manifests'
import { createMissaoSaberManifestFiles } from '@sistemazero/core/activity-manifests/pilot'
import {
  activityManifestDownloadSource,
  parseActivityManifestSource,
} from '../src/lib/activity-manifests'

test('manifestos de bibliotecas: prévia, conflitos, repetição e download em UI isolada', async () => {
  const child = Bun.spawn(
    [process.execPath, 'test', './tests/fixtures/activity-manifests-ui.tsx'],
    {
      cwd: fileURLToPath(new URL('..', import.meta.url)),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  expect({ exitCode, output: exitCode === 0 ? '' : stdout + stderr }).toEqual({
    exitCode: 0,
    output: '',
  })
}, 30_000)

test('o download continua reimportável quando a indentação ultrapassa o limite do arquivo', () => {
  const original = createMissaoSaberManifestFiles()[0]!.manifest
  if (original.kind !== 'library') throw new Error('Biblioteca piloto esperada')
  const entry = original.activities[0]!
  const variants = Array.from({ length: 6 }, (_, index) =>
    entry.content.variants.map((variant) => ({
      ...variant,
      key: `variant-${index}-${variant.key}`,
    })),
  ).flat()
  const manifest = ActivityManifestSchema.parse({
    ...original,
    activities: Array.from({ length: 45 }, (_, index) => ({
      ...entry,
      key: `entry-${index}`,
      content: { ...entry.content, variants },
    })),
  })
  expect(
    new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`).byteLength,
  ).toBeGreaterThan(ACTIVITY_MANIFEST_MAX_BYTES)
  const source = activityManifestDownloadSource(manifest)
  expect(new TextEncoder().encode(source).byteLength).toBeLessThanOrEqual(
    ACTIVITY_MANIFEST_MAX_BYTES,
  )
  expect(parseActivityManifestSource(source, null)).toEqual(manifest)
  expect(activityManifestDownloadSource(original).endsWith('\n')).toBe(true)
})
