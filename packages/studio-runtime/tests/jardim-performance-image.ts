import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { judgeExecutionObservation } from '@sistemazero/core/learning'

// Synthetic official project only. This script is run exclusively on GitHub.
const root = resolve(import.meta.dirname, '../../..')
const scenario = process.argv[2] ?? 'correto'
const count = Number(process.argv[3] ?? 1)
assert(['correto', 'renomeada', 'sem-memoria', 'sem-decisao', 'sem-movimento'].includes(scenario))
assert(Number.isSafeInteger(count) && count >= 1 && count <= 20)
const image = process.env.STUDIO_PERFORMANCE_IMAGE
assert(image && /^sha256:[a-f0-9]{64}$/.test(image), 'Pin the exact qualified image')
const baselineImage = process.env.STUDIO_BASELINE_IMAGE
assert(baselineImage && /^sha256:[a-f0-9]{64}$/.test(baselineImage), 'Pin the rebuilt baseline')
const directory = resolve(root, `.cache/jardim-check-3d-${scenario}`)
const prepare = Bun.spawn(
  ['bun', 'docs/aulas-interativas-tecnico/qa/jardim-browser.ts', '3d', scenario, '--prepare-only'],
  { cwd: root, stdout: 'inherit', stderr: 'inherit' },
)
assert.equal(await prepare.exited, 0)
const options = JSON.parse(await readFile(resolve(directory, 'check-options.json'), 'utf8'))
options.screenshots = false
await writeFile(resolve(directory, 'check-options.json'), JSON.stringify(options))
const expected = (id: string) =>
  scenario === 'sem-movimento'
    ? false
    : scenario === 'sem-memoria'
      ? !['com-regador', 'uma-vez'].includes(id)
      : scenario === 'sem-decisao'
        ? id !== 'sem-regador'
        : true
const uid = process.getuid?.()
const gid = process.getgid?.()
assert(typeof uid === 'number' && typeof gid === 'number', 'Linux qualification only')
const samples = []
await mkdir(resolve(root, '.cache/runtime-performance'), { recursive: true })
for (let sample = 0; sample < count; sample++) {
  const paired = sample < 4
  const pair = [
    ['baseline', baselineImage],
    ['candidate', image],
  ] as const
  const ordered = sample % 2 === 0 ? pair : [pair[1], pair[0]]
  const runs = paired ? ordered : ([['candidate', image]] as const)
  for (const [policy, activeImage] of runs) {
    const started = performance.now()
    const child: Bun.Subprocess<'ignore', 'pipe', 'pipe'> = Bun.spawn(
      [
        'docker',
        'run',
        '--rm',
        '--network',
        'none',
        '--user',
        `${uid}:${gid}`,
        '--cpus',
        '4',
        '--mount',
        `type=bind,src=${directory},dst=/workspace`,
        '--workdir',
        '/workspace',
        '--entrypoint',
        'node',
        activeImage,
        '/opt/sz-runtime/check-objectives.mjs',
      ],
      { cwd: root, stdout: 'pipe', stderr: 'pipe' },
    )
    const [exit, stdout, stderr] = await Promise.all([
      child.exited,
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    assert.equal(exit, 0, stdout + stderr)
    const output = JSON.parse(await readFile(resolve(directory, 'check-result.json'), 'utf8'))
    const verdicts = options.objectives.map(
      (o: { id: string; rule: Parameters<typeof judgeExecutionObservation>[0] }) => ({
        id: o.id,
        ...judgeExecutionObservation(
          o.rule,
          output.observations.find((v: { id: string }) => v.id === o.id),
        ),
      }),
    )
    assert.equal(verdicts.length, 5)
    const result = {
      scenario,
      sample,
      image: activeImage,
      policy,
      phase: paired ? 'paired' : 'candidate-only',
      pairOrder: runs.map(([name]) => name),
      elapsedMs: Math.round(performance.now() - started),
      verdicts,
    }
    samples.push(result)
    await writeFile(
      resolve(root, `.cache/runtime-performance/${scenario}.json`),
      JSON.stringify(samples, null, 2),
    )
    console.log(JSON.stringify(result))
    assert(
      verdicts.every((v: { id: string; passed: boolean }) => v.passed === expected(v.id)),
      'Native gameplay changed an expected verdict',
    )
  }
}
