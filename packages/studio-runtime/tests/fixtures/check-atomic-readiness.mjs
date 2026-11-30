import assert from 'node:assert/strict'
import { access, mkdtemp, open, readFile, rmdir, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { publishReadyFile } from './atomic-readiness.mjs'

const directory = await mkdtemp(join(tmpdir(), 'sz-mp-ready-proof-'))
const path = join(directory, 'ready.json')
let acknowledgeWriting, releaseWriting
const writing = new Promise((resolve) => {
  acknowledgeWriting = resolve
})
const release = new Promise((resolve) => {
  releaseWriting = resolve
})
let publication
try {
  const payload = { url: 'http://127.0.0.1:12345' }
  publication = publishReadyFile(path, payload, async (target, bytes, options) => {
    const handle = await open(target, options.flag)
    try {
      acknowledgeWriting()
      await release
      await handle.writeFile(bytes)
    } finally {
      await handle.close()
    }
  })
  await writing
  try {
    let visible = true
    try {
      await access(path)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      visible = false
    }
    assert.equal(visible, false, 'Ready marker was visible while its JSON was still incomplete')
  } finally {
    releaseWriting()
  }
  await publication
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), payload)
  process.stdout.write(
    'Native readiness publication stayed invisible until its complete JSON was committed.\n',
  )
} finally {
  releaseWriting()
  await publication
  for (const file of [path, `${path}.pending`])
    await unlink(file).catch((error) => {
      if (error.code !== 'ENOENT') throw error
    })
  await rmdir(directory)
}
