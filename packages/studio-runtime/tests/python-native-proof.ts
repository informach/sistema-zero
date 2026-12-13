import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
/** Shared remote-only launcher. The real worker/RPC/SQLite runs in GitHub. */
export async function runPythonNativeProof(options: {
  directory: string
  driver: string
  worker: string
  seed: string
  config: string
  timeoutMs?: number
}) {
  if (process.env.GITHUB_ACTIONS !== 'true') throw new Error('Native proofs run only on GitHub')
  await mkdir(options.directory, { recursive: true })
  const child = Bun.spawn(
    [
      process.env.STUDIO_PYTHON_TEST_NODE ?? 'node',
      options.driver,
      options.worker,
      options.seed,
      options.config,
    ],
    {
      cwd: resolve(import.meta.dirname, '..'),
      windowsHide: true,
      stdout: 'pipe',
      stderr: 'pipe',
      env: {
        ...process.env,
        WRANGLER_SEND_METRICS: 'false',
        WRANGLER_LOG_PATH: resolve(options.directory, 'wrangler.log'),
      },
    },
  )
  const timer = setTimeout(() => child.kill(), options.timeoutMs ?? 45000)
  try {
    const [exit, stdout, stderr] = await Promise.all([
      child.exited,
      Bun.readableStreamToText(child.stdout),
      Bun.readableStreamToText(child.stderr),
    ])
    await Bun.write(
      resolve(options.directory, 'result.json'),
      JSON.stringify({ exit, stdout, stderr }),
    )
    if (exit !== 0) throw new Error(`Private Python lifecycle proof failed: ${stdout}${stderr}`)
    return stdout
  } finally {
    clearTimeout(timer)
    if (child.exitCode === null) child.kill()
  }
}
