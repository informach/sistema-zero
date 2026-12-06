import assert from 'node:assert/strict'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { judgeExecutionObservation } from '@sistemazero/core/learning'

assert(process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux', 'GitHub Linux only')
const root = process.cwd()
const kind = process.argv[2]
assert(['moedas', 'ilha', 'ilha-personalizada'].includes(kind))
async function command(args) {
  const child = Bun.spawn(args, { cwd: root, stdout: 'pipe', stderr: 'pipe' })
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  assert.equal(exit, 0, (stdout + stderr).slice(-4000))
  return stdout
}
const args =
  kind === 'moedas'
    ? [
        'bun',
        'docs/aulas-interativas-tecnico/qa/moedas-browser.ts',
        '3d',
        'correto',
        'bau',
        '--prepare-only',
      ]
    : [
        'bun',
        'docs/aulas-interativas-tecnico/qa/ilha-do-farol-browser.ts',
        kind === 'ilha' ? 'correto' : 'personalizado',
        '--prepare-only',
      ]
await command(args)
const directory = resolve(
  root,
  kind === 'moedas' ? '.cache/moedas-check-3d-correto-bau' : '.cache/ilha-do-farol/host',
)
const optionsPath = resolve(directory, 'check-options.json')
const options = JSON.parse(await readFile(optionsPath, 'utf8'))
options.screenshots = false
await writeFile(optionsPath, JSON.stringify(options))
const imageDirectory = resolve(root, '.cache/runtime-image')
const candidate = (await readFile(resolve(imageDirectory, 'image-id.txt'), 'utf8')).trim()
const baseline = (await readFile(resolve(imageDirectory, 'baseline-image-id.txt'), 'utf8')).trim()
assert([candidate, baseline].every((x) => /^sha256:[a-f0-9]{64}$/.test(x)))
const output = resolve(root, '.cache/other-navigation')
await mkdir(output, { recursive: true })
const results = []
for (let sample = 0; sample < 2; sample++) {
  const policies =
    sample === 0
      ? [
          ['baseline', baseline],
          ['candidate', candidate],
        ]
      : [
          ['candidate', candidate],
          ['baseline', baseline],
        ]
  for (const [policy, image] of policies) {
    for (const name of ['check-result.json', 'memory-peak.txt'])
      await rm(resolve(directory, name), { force: true })
    const start = performance.now()
    await command([
      'docker',
      'run',
      '--rm',
      '--network',
      'none',
      '--user',
      `${process.getuid()}:${process.getgid()}`,
      '--cpus',
      '4',
      '--memory',
      '3g',
      '--mount',
      `type=bind,src=${directory},dst=/workspace`,
      '--workdir',
      '/workspace',
      '--entrypoint',
      'sh',
      image,
      '-c',
      'node /opt/sz-runtime/check-objectives.mjs; status=$?; cat /sys/fs/cgroup/memory.peak > /workspace/memory-peak.txt; exit "$status"',
    ])
    const report = JSON.parse(await readFile(resolve(directory, 'check-result.json'), 'utf8'))
    const memoryPeakBytes = Number(await readFile(resolve(directory, 'memory-peak.txt'), 'utf8'))
    assert(
      Number.isSafeInteger(memoryPeakBytes) &&
        memoryPeakBytes > 0 &&
        memoryPeakBytes <= 3 * 1024 ** 3,
    )
    assert.equal(report.observations.length, options.objectives.length)
    assert(
      report.observations.every((x) => x && !Object.hasOwn(x, 'error') && !x.errors?.length),
      'Unavailable execution is not a valid verdict',
    )
    const verdicts = options.objectives.map((o) => ({
      id: o.id,
      ...judgeExecutionObservation(
        o.rule,
        report.observations.find((x) => x.id === o.id),
      ),
    }))
    const result = {
      kind,
      sample,
      policy,
      image,
      elapsedMs: Math.round(performance.now() - start),
      memoryPeakBytes,
      verdicts,
      observations: report.observations,
    }
    results.push(result)
    await writeFile(resolve(output, `${kind}.json`), JSON.stringify(results, null, 2))
    console.log(
      JSON.stringify({
        kind,
        sample,
        policy,
        elapsedMs: result.elapsedMs,
        memoryPeakBytes,
        verdicts,
      }),
    )
    assert(
      verdicts.every((x) => x.passed === true),
      JSON.stringify(verdicts),
    )
  }
}
