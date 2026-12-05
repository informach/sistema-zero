import { execFileSync } from 'node:child_process'
import { PYTHON_VERSION } from '../src/runtime/python/versions'

/** Tests requiring the compiler's exact CPython. Never substitute a different interpreter. */
export function multiplayerPythonExecutable(): string {
  const probe = (candidate: string) => {
    const actual = execFileSync(
      candidate,
      [
        '-I',
        '-B',
        '-c',
        `import sys; assert '.'.join(map(str, sys.version_info[:3])) == '${PYTHON_VERSION}'; print(sys.executable)`,
      ],
      {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 15_000,
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    ).trim()
    if (!actual) throw new Error('O interpretador Python não informou seu executável.')
    return actual
  }
  const configured = process.env.STUDIO_MULTIPLAYER_PYTHON
  if (configured) {
    try {
      return probe(configured)
    } catch {
      throw new Error(`STUDIO_MULTIPLAYER_PYTHON precisa apontar para CPython ${PYTHON_VERSION}.`)
    }
  }
  for (const candidate of ['python3', 'python']) {
    try {
      return probe(candidate)
    } catch {
      /* Try the next installed toolchain. */
    }
  }
  const found = execFileSync('uv', ['python', 'find', PYTHON_VERSION], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000,
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
  return probe(found)
}
