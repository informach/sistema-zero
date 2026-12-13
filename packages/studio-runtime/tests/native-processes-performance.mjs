import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { availableParallelism, cpus } from 'node:os'
import { resolve } from 'node:path'
import { judgeExecutionObservation } from '@sistemazero/core/learning'

assert(process.env.GITHUB_ACTIONS === 'true' && process.platform === 'linux', 'GitHub Linux only')
const root = resolve(import.meta.dirname, '../../..')
const scenario = process.argv[2]
const count = Number(process.argv[3] ?? 2)
assert(['correto', 'renomeada', 'sem-memoria', 'sem-decisao', 'sem-movimento'].includes(scenario))
assert(Number.isSafeInteger(count) && count >= 1 && count <= 4)
const image = process.env.STUDIO_PERFORMANCE_IMAGE
assert(/^sha256:[a-f0-9]{64}$/.test(image ?? ''))
const uid = process.getuid(),
  gid = process.getgid()
async function command(args) {
  const child = Bun.spawn(args, { cwd: root, stdout: 'pipe', stderr: 'pipe' })
  const [exit, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  return { exit, stdout, stderr }
}
const embedded = await command([
  'docker',
  'run',
  '--rm',
  '--network',
  'none',
  '--entrypoint',
  'cat',
  image,
  '/opt/sz-runtime/check-objectives.mjs',
])
assert.equal(embedded.exit, 0)
const source = embedded.stdout
const hash = createHash('sha256').update(source).digest('hex')
// Read the immutable image, never the working-tree candidate. Verify the expected
// sequential policy before producing any diagnostic variant.
assert(source.includes('const concurrency = renders3d ? 1 : CONCURRENCY'))
assert(source.includes('let browser\n'))
const prepared = await command([
  'bun',
  'docs/aulas-interativas-tecnico/qa/jardim-browser.ts',
  '3d',
  scenario,
  '--prepare-only',
])
assert.equal(prepared.exit, 0, prepared.stdout + prepared.stderr)
const directory = resolve(root, `.cache/jardim-check-3d-${scenario}`)
const optionsFile = resolve(directory, 'check-options.json')
const options = JSON.parse(await readFile(optionsFile, 'utf8'))
options.screenshots = false
await writeFile(optionsFile, JSON.stringify(options))
const outputDirectory = resolve(root, '.cache/native-processes')
await mkdir(outputDirectory, { recursive: true })
const policySelection = process.env.SZ_NATIVE_PROCESS_POLICIES
assert(
  [undefined, 'shared-only', 'shader-threads', 'trusted-shader-threads'].includes(policySelection),
)
const trustedShader = policySelection === 'trusted-shader-threads'
const shaderThreads = policySelection === 'shader-threads' || trustedShader
const policies = trustedShader
  ? ['baseline', 'shared2', 'shared2trusted1', 'shared2trusted2']
  : shaderThreads
    ? ['baseline', 'shared2', 'shared2threads1', 'shared2threads2']
    : policySelection === 'shared-only'
      ? ['baseline', 'shared2']
      : ['baseline', 'shared2', 'isolated2']
// Only synthetic GitHub diagnostics use this telemetry. No learner values are captured.
const gpuProbe = `
async function captureDiagnosticGpuWorkers(index) {
  const processes = [];
  // Chromium may replace its OS command line. Ask this browser for its actual
  // GPU PIDs instead of inferring ownership from a command-line substring.
  const session = await browser.newBrowserCDPSession();
  let info;
  try {
    info = await session.send('SystemInfo.getProcessInfo');
  } finally {
    await session.detach();
  }
  for (const process of info.processInfo) {
    if (process.type !== 'GPU' || !Number.isSafeInteger(process.id) || process.id <= 0) continue;
    const pid = String(process.id);
    try {
      const cwd = await fs.readlink('/proc/' + pid + '/cwd');
      const exe = await fs.readlink('/proc/' + pid + '/exe');
      const library = await fs.readFile(path.join(path.dirname(exe), 'libvk_swiftshader.so'));
      const ids = await fs.readdir('/proc/' + pid + '/task');
      const names = await Promise.all(ids.map(id => fs.readFile('/proc/' + pid + '/task/' + id + '/comm', 'utf8').catch(() => '')));
      processes.push({
        cwdIsWorkspace: cwd === root,
        cwdIsTrustedRuntime: cwd === '/opt/sz-runtime',
        configurationSupported: library.includes(Buffer.from('SwiftShader.ini')) && library.includes(Buffer.from('ThreadCount')),
        totalThreads: ids.length,
        namedPoolThreads: names.filter(name => name.startsWith('Thread<')).length
      });
    } catch {
      processes.push({ inspectionUnavailable: true });
    }
  }
  if (processes.length === 0) throw new Error('Diagnostic GPU process unavailable');
  await fs.writeFile(path.join(root, 'gpu-workers-' + index + '.json'), JSON.stringify(processes));
}
`
function decorateDiagnostic(script) {
  if (!shaderThreads) return script
  const anchor = "  await measure('models-ready', index, () => waitForModels(page, probe))"
  return `${replaceOnce(script, anchor, `${anchor}\n  await captureDiagnosticGpuWorkers(index)`)}\n${gpuProbe}`
}
function replaceOnce(value, before, after) {
  assert.equal(value.split(before).length - 1, 1, `Unique anchor: ${before.slice(0, 60)}`)
  return value.replace(before, after)
}
function variant(policy) {
  if (policy === 'baseline') return decorateDiagnostic(source)
  if (policy.startsWith('shared2')) {
    let script = replaceOnce(
      source,
      'const concurrency = renders3d ? 1 : CONCURRENCY',
      'const concurrency = renders3d ? 2 : CONCURRENCY',
    )
    if (policy.startsWith('shared2trusted')) {
      const anchor = "  browser = await measure('browser-start', 0, () =>"
      script = replaceOnce(script, anchor, `  process.chdir('/opt/sz-runtime')\n${anchor}`)
    }
    return decorateDiagnostic(script)
  }
  const size = 2
  let result = replaceOnce(source, 'let browser\n', 'const browsers = []\nlet browser\n')
  const launchStart = result.indexOf('  browser = await chromium.launch({')
  const launchEnd = result.indexOf('  const queue =', launchStart)
  assert(launchStart > 0 && launchEnd > launchStart)
  const launch = result.slice(launchStart, launchEnd)
  const create = launch.replace('  browser = await ', '    const owned = await ')
  result =
    result.slice(0, launchStart) +
    `  for (let worker = 0; worker < Math.min(${size}, objectives.length); worker++) {\n${create}    browsers.push(owned)\n  }\n` +
    result.slice(launchEnd)
  result = replaceOnce(
    result,
    'const concurrency = renders3d ? 1 : CONCURRENCY',
    `const concurrency = renders3d ? ${size} : CONCURRENCY`,
  )
  result = replaceOnce(result, '}, async () => {', '}, async (_, worker) => {')
  result = replaceOnce(
    result,
    'runObjective(next.objective, next.index)',
    'runObjective(next.objective, next.index, browsers[worker])',
  )
  result = replaceOnce(
    result,
    'if (browser) await browser.close().catch(() => undefined)',
    'await Promise.all(browsers.map((owned) => owned.close().catch(() => undefined)))',
  )
  result = replaceOnce(
    result,
    'async function runObjective(objective, index) {',
    'async function runObjective(objective, index, activeBrowser = browser) {',
  )
  result = replaceOnce(
    result,
    'const context = await browser.newContext({',
    'const context = await activeBrowser.newContext({',
  )
  return decorateDiagnostic(result)
}
const expected = (id) =>
  scenario === 'sem-movimento'
    ? false
    : scenario === 'sem-memoria'
      ? !['com-regador', 'uma-vez'].includes(id)
      : scenario === 'sem-decisao'
        ? id !== 'sem-regador'
        : true
const hardware = {
  cpuCount: cpus().length,
  availableParallelism: availableParallelism(),
  model: cpus()[0]?.model,
}
console.log(JSON.stringify({ hardware }))
const results = []
for (let sample = 0; sample < count; sample++) {
  const order = sample % 2 ? [...policies].reverse() : policies
  for (const policy of order) {
    const configuredThreads =
      policy === 'shared2threads1' || policy === 'shared2trusted1'
        ? 1
        : policy === 'shared2threads2' || policy === 'shared2trusted2'
          ? 2
          : null
    const configuration = resolve(directory, 'SwiftShader.ini')
    if (configuredThreads === null) await rm(configuration, { force: true })
    else await writeFile(configuration, `[Processor]\nThreadCount=${configuredThreads}\n`)
    const trustedConfiguration = resolve(outputDirectory, 'SwiftShader.ini')
    if (policy.startsWith('shared2trusted'))
      await writeFile(trustedConfiguration, `[Processor]\nThreadCount=${configuredThreads}\n`)
    for (let index = 0; index < options.objectives.length; index++)
      await rm(resolve(directory, `gpu-workers-${index}.json`), { force: true })
    const script = resolve(outputDirectory, `${policy}.mjs`)
    await writeFile(script, variant(policy))
    const syntax = await command(['node', '--check', script])
    assert.equal(syntax.exit, 0, syntax.stderr)
    for (const file of ['check-result.json', 'memory-peak.txt'])
      await rm(resolve(directory, file), { force: true })
    const started = performance.now()
    const run = await command([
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
      '--mount',
      `type=bind,src=${directory},dst=/workspace`,
      '--mount',
      `type=bind,src=${script},dst=/opt/sz-runtime/check-objectives.mjs,readonly`,
      ...(policy.startsWith('shared2trusted')
        ? [
            '--mount',
            `type=bind,src=${trustedConfiguration},dst=/opt/sz-runtime/SwiftShader.ini,readonly`,
          ]
        : []),
      '--workdir',
      '/workspace',
      '--entrypoint',
      'sh',
      image,
      '-c',
      'node /opt/sz-runtime/check-objectives.mjs; status=$?; cat /sys/fs/cgroup/memory.peak > /workspace/memory-peak.txt; exit "$status"',
    ])
    const elapsedMs = Math.round(performance.now() - started)
    const raw = await readFile(resolve(directory, 'check-result.json'), 'utf8').catch(() => 'null')
    const observations = JSON.parse(raw)?.observations ?? []
    const memoryPeakBytes = Number(
      await readFile(resolve(directory, 'memory-peak.txt'), 'utf8').catch(() => '0'),
    )
    const verdicts = options.objectives.map((objective) => ({
      id: objective.id,
      ...judgeExecutionObservation(
        objective.rule,
        observations.find((item) => item.id === objective.id),
      ),
    }))
    const noGenericErrors =
      observations.length === 5 && observations.every((item) => !item.error && !item.errors?.length)
    const gpuWorkers = shaderThreads
      ? await Promise.all(
          options.objectives.map((_, index) =>
            readFile(resolve(directory, `gpu-workers-${index}.json`), 'utf8')
              .then(JSON.parse)
              .catch(() => null),
          ),
        )
      : undefined
    const matchesGolden =
      run.exit === 0 &&
      Number.isSafeInteger(memoryPeakBytes) &&
      memoryPeakBytes > 0 &&
      memoryPeakBytes <= 3 * 1024 ** 3 &&
      verdicts.length === 5 &&
      noGenericErrors &&
      verdicts.every((v) => v.passed === expected(v.id))
    const result = {
      diagnosticOnly: true,
      sourceHash: hash,
      scriptSha256: createHash('sha256').update(variant(policy)).digest('hex'),
      configuredThreads,
      ...(gpuWorkers ? { gpuWorkers } : {}),
      scenario,
      sample,
      order,
      policy,
      elapsedMs,
      memoryPeakBytes,
      exit: run.exit,
      matchesGolden,
      noGenericErrors,
      verdicts,
      observations,
      ...(run.exit ? { stderr: run.stderr.slice(-4000), stdout: run.stdout.slice(-4000) } : {}),
    }
    results.push(result)
    await writeFile(resolve(outputDirectory, `${scenario}.json`), JSON.stringify(results, null, 2))
    console.log(
      JSON.stringify({
        scenario,
        sample,
        policy,
        elapsedMs,
        memoryPeakBytes,
        matchesGolden,
        exit: run.exit,
      }),
    )
  }
}
assert(
  results.filter((r) => r.policy === 'baseline').every((r) => r.matchesGolden),
  'Preserved baseline must pass before drawing conclusions',
)
const summary = Object.fromEntries(
  policies.map((policy) => {
    const rows = results.filter((r) => r.policy === policy)
    return [
      policy,
      {
        count: rows.length,
        allGolden: rows.every((r) => r.matchesGolden),
        timings: rows.map((r) => r.elapsedMs),
        memoryPeaks: rows.map((r) => r.memoryPeakBytes),
        ...(shaderThreads ? { gpuWorkers: rows.map((r) => r.gpuWorkers) } : {}),
      },
    ]
  }),
)
await writeFile(
  resolve(outputDirectory, `${scenario}-summary.json`),
  JSON.stringify(
    { diagnosticOnly: true, scenario, image, sourceHash: hash, hardware, summary },
    null,
    2,
  ),
)
console.log(JSON.stringify({ diagnosticOnly: true, scenario, summary }))
