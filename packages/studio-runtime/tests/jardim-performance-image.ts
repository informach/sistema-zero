import assert from 'node:assert/strict'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { judgeExecutionObservation } from '@sistemazero/core/learning'

// Synthetic official project only. This script is run exclusively on GitHub.
assert(process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux', 'GitHub Linux only')
const root = resolve(import.meta.dirname, '../../..')
const scenario = process.argv[2] ?? 'correto'
const count = Number(process.argv[3] ?? 1)
assert(['correto', 'renomeada', 'sem-memoria', 'sem-decisao', 'sem-movimento'].includes(scenario))
assert(Number.isSafeInteger(count) && count >= 1 && count <= 20)
const image = process.env.STUDIO_PERFORMANCE_IMAGE
assert(image && /^sha256:[a-f0-9]{64}$/.test(image), 'Pin the exact qualified image')
const baselineImage = process.env.STUDIO_BASELINE_IMAGE
const compareBaseline = process.env.STUDIO_COMPARE_BASELINE !== 'off'
if (compareBaseline)
  assert(baselineImage && /^sha256:[a-f0-9]{64}$/.test(baselineImage), 'Pin the rebuilt baseline')
const directory = resolve(root, `.cache/jardim-check-3d-${scenario}`)
const prepare = Bun.spawn(
  ['bun', 'docs/aulas-interativas-tecnico/qa/jardim-browser.ts', '3d', scenario, '--prepare-only'],
  { cwd: root, stdout: 'inherit', stderr: 'inherit' },
)
assert.equal(await prepare.exited, 0)
const options = JSON.parse(await readFile(resolve(directory, 'check-options.json'), 'utf8'))
const captureDiagnostic = process.env.STUDIO_CAPTURE_DIAGNOSTIC === 'true'
options.screenshots = captureDiagnostic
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
  const paired = compareBaseline && sample < 4
  const pair = [
    ['baseline', baselineImage ?? image],
    ['candidate', image],
  ] as const
  const ordered = sample % 2 === 0 ? pair : [pair[1], pair[0]]
  const runs = paired ? ordered : ([['candidate', image]] as const)
  for (const [policy, activeImage] of runs) {
    for (const file of [
      'check-result.json',
      'memory-peak.txt',
      'check-timings.json',
      'cpu-stat.txt',
    ])
      await rm(resolve(directory, file), { force: true })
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
        '--memory',
        '3g',
        '--env',
        'SZ_CHECK_TIMINGS=1',
        '--mount',
        `type=bind,src=${directory},dst=/workspace`,
        '--workdir',
        '/workspace',
        '--entrypoint',
        'sh',
        activeImage,
        '-c',
        'node /opt/sz-runtime/check-objectives.mjs; status=$?; cat /sys/fs/cgroup/memory.peak > /workspace/memory-peak.txt; cat /sys/fs/cgroup/cpu.stat > /workspace/cpu-stat.txt; exit "$status"',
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
    const timings: unknown = JSON.parse(
      await readFile(resolve(directory, 'check-timings.json'), 'utf8'),
    )
    assert(Array.isArray(timings) && timings.length > 0 && timings.length <= 1000)
    assert(
      timings.every(
        (row) =>
          row &&
          typeof row === 'object' &&
          Object.keys(row).every((key) => ['stage', 'index', 'elapsedMs'].includes(key)) &&
          [
            'browser-start',
            'browser-close',
            'objective',
            'context',
            'page-load',
            'probe',
            'ready',
            'models-ready',
            'actions',
            'observe',
            'context-close',
          ].includes(row.stage) &&
          Number.isSafeInteger(row.index) &&
          row.index >= 0 &&
          row.index < options.objectives.length &&
          Number.isFinite(row.elapsedMs) &&
          row.elapsedMs >= 0,
      ),
      'Host phase diagnostics must be bounded and contain no learner content',
    )
    assert.equal(
      timings.filter((row) => row.stage === 'objective').length,
      options.objectives.length,
    )
    const memoryPeakBytes = Number(await readFile(resolve(directory, 'memory-peak.txt'), 'utf8'))
    assert(
      Number.isSafeInteger(memoryPeakBytes) &&
        memoryPeakBytes > 0 &&
        memoryPeakBytes <= 3 * 1024 ** 3,
    )
    // Cumulative kernel counters from this exact container, after the game exits.
    // No polling, browser flags, overlays or learner-state inspection are added.
    const cpuKeys = new Set([
      'usage_usec',
      'user_usec',
      'system_usec',
      'nr_periods',
      'nr_throttled',
      'throttled_usec',
    ])
    const rawCpu = await readFile(resolve(directory, 'cpu-stat.txt'), 'utf8')
    assert(rawCpu.length > 0 && rawCpu.length <= 4096)
    const cpu: Record<string, number> = {}
    for (const line of rawCpu.trim().split('\n')) {
      const fields = line.trim().split(/\s+/)
      assert(fields.length === 2 && /^[a-z_.]+$/.test(fields[0]) && /^\d+$/.test(fields[1]))
      if (!cpuKeys.has(fields[0])) continue
      assert(!Object.hasOwn(cpu, fields[0]))
      const value = Number(fields[1])
      assert(Number.isSafeInteger(value) && value >= 0)
      cpu[fields[0]] = value
    }
    assert(Object.keys(cpu).length === cpuKeys.size)
    assert.equal(output.observations.length, options.objectives.length)
    await writeFile(
      resolve(root, `.cache/runtime-performance/${scenario}-${sample}-${policy}-execution.json`),
      JSON.stringify(
        { scenario, sample, policy, image: activeImage, captureDiagnostic, output, timings, cpu },
        null,
        2,
      ),
    )
    assert(
      output.observations.every(
        (item: { error?: unknown; errors?: unknown[] } | null) =>
          item !== null && !Object.hasOwn(item, 'error') && !item.errors?.length,
      ),
      'An unavailable execution must not masquerade as a successful negative control',
    )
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
      phase: captureDiagnostic ? 'capture-diagnostic' : paired ? 'paired' : 'candidate-only',
      captureDiagnostic,
      pairOrder: runs.map(([name]) => name),
      elapsedMs: Math.round(performance.now() - started),
      memoryPeakBytes,
      cpu,
      timings,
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
