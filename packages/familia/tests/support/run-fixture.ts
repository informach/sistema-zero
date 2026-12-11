import { resolve } from 'node:path'

/** Native HTTP fixtures avoid the package's automatic DOM preload; SSR keeps its DOM setup. */
export async function runBunFixture(
  name: string,
  environment: 'dom' | 'native' = 'dom',
): Promise<void> {
  const child = Bun.spawn(
    [process.execPath, '--no-env-file', 'test', resolve(import.meta.dir, '../fixtures', name)],
    {
      cwd: resolve(import.meta.dir, environment === 'native' ? '../../../..' : '../..'),
      stdout: 'pipe',
      stderr: 'pipe',
    },
  )
  const deadline = setTimeout(() => child.kill(), 25000)
  try {
    const [out, err, code] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ])
    if (code !== 0) throw new Error(`Fixture ${name} terminou com ${code}.\n${out}${err}`)
  } finally {
    clearTimeout(deadline)
  }
}
