import { expect, test } from 'bun:test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { verifyKernelArtifact } from '../src/abi'

const artifact = resolve(import.meta.dir, '../../../.cache/multiplayer-sim/multiplayer_sim.wasm')

test('o artefato construído tem ABI 1, dois backends e memória fixa', async () => {
  await expect(verifyKernelArtifact(await readFile(artifact))).resolves.toBeUndefined()
})

test('recusa binário truncado', async () => {
  await expect(
    verifyKernelArtifact(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1])),
  ).rejects.toThrow()
})

test('recusa imports antes de instanciar o módulo', async () => {
  const importing = new Uint8Array([
    0,
    97,
    115,
    109,
    1,
    0,
    0,
    0,
    1,
    4,
    1,
    96,
    0,
    0, // type () -> ()
    2,
    7,
    1,
    1,
    120,
    1,
    121,
    0,
    0, // import x.y
  ])
  expect(WebAssembly.validate(importing)).toBe(true)
  await expect(verifyKernelArtifact(importing)).rejects.toThrow('importar capacidades')
})

function leb(bytes: Uint8Array, start: number): { value: number; next: number } {
  let value = 0
  for (let offset = 0; offset < 5; offset++) {
    const byte = bytes[start + offset]
    if (byte === undefined) throw new Error('Fixture WASM truncada.')
    value += (byte & 127) * 2 ** (7 * offset)
    if ((byte & 128) === 0) return { value, next: start + offset + 1 }
  }
  throw new Error('LEB inválido na fixture.')
}

test('um módulo válido que permite crescer a memória é recusado', async () => {
  const bytes = new Uint8Array(await readFile(artifact))
  let changed = false
  for (let offset = 8; offset < bytes.length; ) {
    const section = bytes[offset]
    const size = leb(bytes, offset + 1)
    if (section === 5) {
      const count = leb(bytes, size.next)
      const flags = leb(bytes, count.next)
      const minimum = leb(bytes, flags.next)
      const maximum = leb(bytes, minimum.next)
      expect(count.value).toBe(1)
      expect(flags.value).toBe(1)
      expect(minimum.value).toBe(512)
      expect(maximum.value).toBe(512)
      bytes[maximum.next - 1] = 8 // 1024 páginas: continua válido, mas deixa crescer.
      changed = true
      break
    }
    offset = size.next + size.value
  }
  expect(changed).toBe(true)
  expect(WebAssembly.validate(bytes)).toBe(true)
  await expect(verifyKernelArtifact(bytes)).rejects.toThrow('permitiu crescer memória')
})
