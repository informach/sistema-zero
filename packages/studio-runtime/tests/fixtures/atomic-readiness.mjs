import { rename, unlink, writeFile } from 'node:fs/promises'

/** Test-process IPC. The optional writer controls actual filesystem boundaries in regression tests. */
export async function publishReadyFile(path, value, writer = writeFile) {
  const pending = `${path}.pending`
  try {
    await writer(pending, JSON.stringify(value), { flag: 'wx' })
    await rename(pending, path)
  } finally {
    await unlink(pending).catch((error) => {
      if (error.code !== 'ENOENT') throw error
    })
  }
}
