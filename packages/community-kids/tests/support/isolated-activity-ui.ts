import { resolve } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

/** Drains the child even on failure, without retaining a recursive DOM dump in memory. */
async function boundedOutput(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let tail = ''
  let truncated = false
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      tail += decoder.decode(value, { stream: true })
      if (tail.length > 32_768) {
        tail = tail.slice(-32_768)
        truncated = true
      }
    }
    tail += decoder.decode()
  } finally {
    reader.releaseLock()
  }
  return (truncated ? '[earlier output omitted; final 32768 characters follow]\n' : '') + tail
}

/** Bun module mocks are process-wide; each activity scenario owns its module registry. */
export async function runIsolatedActivityUi(fixture: string) {
  const root = resolve(import.meta.dir, '../../../..')
  const child = Bun.spawn(
    [
      process.execPath,
      '--no-env-file',
      'test',
      '--preload',
      './packages/community-kids/test-setup.ts',
      `./packages/community-kids/tests/fixtures/${fixture}`,
    ],
    { cwd: root, stdout: 'pipe', stderr: 'pipe' },
  )
  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    child.kill('SIGKILL')
  }, 25_000)
  try {
    const [code, stdout, stderr] = await Promise.all([
      child.exited,
      boundedOutput(child.stdout),
      boundedOutput(child.stderr),
    ])
    const output = stripVTControlCharacters(stdout + stderr)
    return {
      code,
      stdout,
      stderr,
      timedOut,
      passedCases: Number(/(?:^|\n)\s*(\d+) pass\b/.exec(output)?.[1] ?? 0),
    }
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill('SIGKILL')
    await child.exited
  }
}
