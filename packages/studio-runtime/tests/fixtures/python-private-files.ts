import { open, writeFile } from 'node:fs/promises'

/** Streaming QA filesystem port shared by the private compiler/SDK adapters. */
export async function writePrivatePythonFile(
  file: string,
  body: string | ReadableStream<Uint8Array>,
) {
  if (typeof body === 'string') {
    await writeFile(file, body, 'utf8')
    return
  }
  const output = await open(file, 'w'),
    reader = body.getReader()
  try {
    for (;;) {
      const next = await reader.read()
      if (next.done) break
      let offset = 0
      while (offset < next.value.byteLength) {
        const result = await output.write(next.value, offset, next.value.byteLength - offset)
        if (result.bytesWritten <= 0) throw new Error('Private filesystem write made no progress')
        offset += result.bytesWritten
      }
    }
  } finally {
    reader.releaseLock()
    await output.close()
  }
}
