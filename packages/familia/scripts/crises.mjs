import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const sharp = createRequire(new URL('../../admin/package.json', import.meta.url))('sharp')
const source = await readFile(
  new URL(
    '../../../docs/propostas/frustracoes-e-crises-2027-01-02/atividades/desenhos.txt',
    import.meta.url,
  ),
  'utf8',
)
const files = source
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(' | ')[0])
files.push('beto/derramou-3-c')
assert.equal(new Set(files).size, 88)
const hashes = new Map()
for (const key of files) {
  for (const width of [720, 1440]) {
    const name = key + (width === 720 ? '-720' : '') + '.webp'
    const path = fileURLToPath(new URL('../public/atividades/crises/' + name, import.meta.url))
    const file = await readFile(path)
    assert.ok(file.length <= (width === 720 ? 25000 : 70000), name + ' acima do peso')
    const img = sharp(file)
    const m = await img.metadata()
    const height = (width * 9) / 16
    assert.equal(m.format, 'webp', name)
    assert.equal(m.width, width, name)
    assert.equal(m.height, height, name)
    const { data, info } = await img
      .flatten({ background: '#fff' })
      .toColourspace('srgb')
      .raw()
      .toBuffer({ resolveWithObject: true })
    assert.equal(info.channels, 3)
    const hash = createHash('sha256').update(data).digest('hex')
    assert.ok(!hashes.has(hash), name + ' repete ' + hashes.get(hash))
    hashes.set(hash, name)
    for (const [offset, step, length] of [
      [0, 1, width],
      [(height - 1) * width, 1, width],
      [0, width, height],
      [width - 1, width, height],
    ]) {
      let white = 0
      for (let i = 0; i < length; i++) {
        const k = (offset + step * i) * 3
        if (Math.min(data[k], data[k + 1], data[k + 2]) > 248) white++
      }
      assert.ok(white / length < 0.97, name + ' tem faixa branca')
    }
  }
}
console.log(hashes.size, 'arquivos de cena conferidos')
