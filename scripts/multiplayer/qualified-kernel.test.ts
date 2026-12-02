import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readQualifiedKernel, verifyQualifiedKernel } from './qualified-kernel'

test('o artefato atual passa por fonte, build, lock e ABI', async () => {
  const artifact = await readQualifiedKernel()
  expect(artifact.bytes.length).toBeGreaterThan(0)
  expect(artifact.hash).toMatch(/^[a-f0-9]{64}$/)
})

test.each([
  ['fonte antiga', { sourceHash: '0'.repeat(64) }],
  ['build não reproduzível', { reproducible: false }],
  ['compilador diferente', { rust: 'rustc 1.99.0' }],
  ['hash adulterado', { sha256: '0'.repeat(64) }],
] as const)('recusa %s', async (_name, override) => {
  const artifact = await readQualifiedKernel()
  await expect(
    verifyQualifiedKernel(
      artifact.bytes,
      {
        rust: 'rustc 1.100.1 (fixture)',
        reproducible: true,
        sourceHash: artifact.sourceHash,
        sha256: artifact.hash,
        ...override,
      },
      { sourceHash: artifact.sourceHash, wasmHash: artifact.hash },
    ),
  ).rejects.toThrow()
})

test('hashes corretos não substituem a conferência da ABI', async () => {
  const artifact = await readQualifiedKernel()
  const bytes = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])
  const hash = createHash('sha256').update(bytes).digest('hex')
  await expect(
    verifyQualifiedKernel(
      bytes,
      {
        rust: 'rustc 1.100.1 (fixture)',
        reproducible: true,
        sourceHash: artifact.sourceHash,
        sha256: hash,
      },
      { sourceHash: artifact.sourceHash, wasmHash: hash },
    ),
  ).rejects.toThrow()
})

test('o lock também precisa declarar o mesmo artefato', async () => {
  const artifact = await readQualifiedKernel()
  await expect(
    verifyQualifiedKernel(
      artifact.bytes,
      {
        rust: 'rustc 1.100.1 (fixture)',
        reproducible: true,
        sourceHash: artifact.sourceHash,
        sha256: artifact.hash,
      },
      { sourceHash: artifact.sourceHash, wasmHash: '0'.repeat(64) },
    ),
  ).rejects.toThrow()
})
