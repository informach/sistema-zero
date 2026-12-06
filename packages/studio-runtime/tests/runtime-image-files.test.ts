import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { assertRuntimeImageModuleCoverage } from '../scripts/runtime-image-files'

const dockerfile = new URL('../Dockerfile', import.meta.url)
const readModule = (name: string) =>
  readFile(new URL(`../runtime/${name}`, import.meta.url), 'utf8')

test('the real image packages the entire relative ESM dependency graph', async () => {
  await expect(
    assertRuntimeImageModuleCoverage(await readFile(dockerfile, 'utf8'), readModule),
  ).resolves.toBeUndefined()
})

test('a missing nested dependency is detected before building or running the image', async () => {
  const omitted = (await readFile(dockerfile, 'utf8')).replace(
    ' runtime/check-probe-globals.mjs',
    '',
  )
  await expect(assertRuntimeImageModuleCoverage(omitted, readModule)).rejects.toThrow(
    'Runtime image is missing check-probe-globals.mjs, imported by check-objectives.mjs.',
  )
})
