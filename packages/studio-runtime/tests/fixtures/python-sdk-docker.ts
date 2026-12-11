import assert from 'node:assert/strict'
import { chmod, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { PythonInspectionSandbox } from '../../src/python-inspection'
import { writePrivatePythonFile } from './python-private-files'

/** Remote QA port for the production adapter. A create reservation is awaited by
 * cleanup so a late Docker creation cannot escape an earlier cancellation. */
export async function pythonSdkDockerSandbox(
  directory: string,
  image: string,
  operation: 'sdk-curation' | 'source-analysis' | 'mission' = 'sdk-curation',
) {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  await mkdir(directory, { recursive: true })
  await chmod(directory, 0o777)
  const name = `sdk-service-${crypto.randomUUID().replaceAll('-', '')}`
  const driver =
    operation === 'sdk-curation'
      ? '/opt/sz-runtime/python-sdk-curation.mjs'
      : '/opt/sz-runtime/python-source-analysis.mjs'
  const workspace = operation === 'source-analysis' ? 'python-source-analysis' : 'python-inspection'
  let missionPhase = 0
  let disposed = false,
    confirmed = false
  let reservation: Promise<void> | undefined, destruction: Promise<void> | undefined
  async function command(args: string[]) {
    const child = Bun.spawn(args, { stdout: 'pipe', stderr: 'pipe', windowsHide: true })
    const [exitCode, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    return { exitCode, stdout, stderr }
  }
  function target(input: string) {
    const match = new RegExp(`^/workspace/${workspace}/[a-f0-9]{32}(?:/(.*))?$`).exec(input)
    if (!match) throw new Error('Unexpected private SDK workspace')
    const resolved = path.resolve(directory, match[1] ?? '')
    if (resolved !== directory && !resolved.startsWith(`${directory}${path.sep}`))
      throw new Error('SDK workspace escaped')
    return resolved
  }
  const check = () => {
    if (disposed) throw new Error('SDK sandbox retired')
  }
  const sandbox: PythonInspectionSandbox = {
    async mkdir(input) {
      check()
      await mkdir(target(input), { recursive: true })
      check()
    },
    async writeFile(input, data) {
      check()
      await writePrivatePythonFile(target(input), data)
      check()
    },
    async readFile(input) {
      check()
      const relative = path.relative(directory, target(input)).split(path.sep).join('/')
      const copied = path.join(directory, `.rpc-read-${crypto.randomUUID()}.json`)
      // Preserve mode 0600 and model an SDK byte RPC, rather than changing UID or permissions.
      const result = await command([
        'docker',
        'cp',
        `${name}:/workspace/sdk-service/${relative}`,
        copied,
      ])
      assert.equal(result.exitCode, 0, result.stderr)
      check()
      return { content: await readFile(copied, 'utf8') }
    },
    async exec(input, options) {
      check()
      if (operation === 'mission') {
        const drivers = [
          'node /opt/sz-runtime/python-inspect.mjs',
          'node /opt/sz-runtime/python-mission.mjs',
        ]
        assert.equal(input, drivers[missionPhase], 'Mission phases must execute once in order')
        missionPhase++
      } else assert.equal(input, `node ${driver}`)
      assert.equal(target(options.cwd), directory)
      if (reservation && operation !== 'mission')
        throw new Error('SDK producer may execute only once')
      reservation ??= (async () => {
        const created = await command([
          'docker',
          'create',
          '--name',
          name,
          '--network',
          'none',
          '--memory',
          '1g',
          '--cpus',
          '1',
          '--pids-limit',
          '256',
          '--read-only',
          '--cap-drop',
          'ALL',
          '--security-opt',
          'no-new-privileges',
          '--tmpfs',
          '/tmp:rw,nosuid,nodev,size=256m',
          '--mount',
          `type=bind,source=${directory},target=/workspace/sdk-service`,
          '--workdir',
          '/workspace/sdk-service',
          '--entrypoint',
          'node',
          image,
          ...(operation === 'mission' ? ['-e', 'setInterval(() => {}, 60000)'] : [driver]),
        ])
        assert.equal(created.exitCode, 0, created.stderr)
      })()
      await reservation
      check()
      if (operation === 'mission') {
        if (missionPhase === 1) {
          const started = await command(['docker', 'start', name])
          assert.equal(started.exitCode, 0, started.stderr)
          check()
        }
        const script =
          missionPhase === 1
            ? '/opt/sz-runtime/python-inspect.mjs'
            : '/opt/sz-runtime/python-mission.mjs'
        const result = await command([
          'docker',
          'exec',
          '--workdir',
          '/workspace/sdk-service',
          name,
          'node',
          script,
        ])
        check()
        await Bun.write(
          path.join(directory, `mission-phase-${missionPhase}.json`),
          JSON.stringify(result),
        )
        return { success: result.exitCode === 0, stdout: result.stdout, stderr: result.stderr }
      }
      const started = await command(['docker', 'start', '--attach', name])
      check()
      await Bun.write(path.join(directory, 'process.json'), JSON.stringify(started))
      if (operation === 'sdk-curation' && started.exitCode !== 0) {
        const diagnostic = await command([
          'docker',
          'cp',
          `${name}:/workspace/sdk-service/python-sdk-curation-diagnostic.json`,
          path.join(directory, 'sdk-header-diagnostic.json'),
        ])
        await Bun.write(path.join(directory, 'diagnostic-copy.json'), JSON.stringify(diagnostic))
      }
      const inspected = await command([
        'docker',
        'inspect',
        name,
        '--format',
        '{{.State.ExitCode}}',
      ])
      assert.equal(inspected.exitCode, 0, inspected.stderr)
      return {
        success: started.exitCode === 0 && inspected.stdout.trim() === '0',
        stdout: started.stdout,
        stderr: started.stderr,
      }
    },
    destroy() {
      disposed = true
      if (destruction) return destruction
      const pending = (async () => {
        if (reservation) {
          await reservation
          const removed = await command(['docker', 'rm', '-f', name])
          assert.equal(removed.exitCode, 0, removed.stderr)
        }
        confirmed = true
      })().catch((error) => {
        if (destruction === pending) destruction = undefined
        throw error
      })
      destruction = pending
      return pending
    },
  }
  return { sandbox, confirmed: () => confirmed }
}
