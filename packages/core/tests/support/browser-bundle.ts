import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

/** Cada compilação possui o próprio resolver: Bun1.3.11 corrompe o cache no segundo Bun.build. */
export async function browserBundle(entrypoint: string): Promise<string> {
  const { stdout } = await run(
    process.execPath,
    ['build', entrypoint, '--target', 'browser', '--minify'],
    { encoding: 'utf8', timeout: 4000, maxBuffer: 4 * 1024 * 1024, windowsHide: true },
  )
  return stdout
}
