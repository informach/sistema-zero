import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  canonicalRulesBytes,
  KERNEL_ABI,
  MULTIPLAYER_LIMITS_V1 as limits,
  validateRules,
} from '@sistemazero/core/multiplayer'
import { load2dFixture, replay2dInputs } from '../tests/fixtures/replay-2d'
import { load3dFixture, replay3dInputs } from '../tests/fixtures/replay-3d'
import { loadHybridFixture, replayHybridInputs } from '../tests/fixtures/replay-hybrid'
import { loadVoxelFixture, replayVoxelInputs } from '../tests/fixtures/replay-voxel'
import { type ParityTrace, type ReplayPlan, replay, sha256 } from '../tests/parity-harness'

const dimension = process.argv
  .find((arg) => arg.startsWith('--dimension='))
  ?.slice('--dimension='.length)
if (dimension !== '2d' && dimension !== '3d') throw new Error('Dimensão de qualificação inválida.')
const requestedScenario = process.argv
  .find((arg) => arg.startsWith('--scenario='))
  ?.slice('--scenario='.length)
if (
  requestedScenario !== undefined &&
  requestedScenario !== 'race' &&
  requestedScenario !== 'voxel' &&
  requestedScenario !== 'hybrid'
)
  throw new Error('Cenário de qualificação inválido.')
if (dimension === '2d' && (requestedScenario === 'voxel' || requestedScenario === 'hybrid'))
  throw new Error('O cenário exige 3D.')
const root = resolve(import.meta.dir, '../../..')
let qualificationKernelHash: string | undefined
async function qualifyScenario(scenario: 'race' | 'voxel' | 'hybrid'): Promise<void> {
  const directory = resolve(
    root,
    `.cache/multiplayer-sim/parity-${dimension}${scenario === 'race' ? '' : `-${scenario}`}`,
  )
  await mkdir(directory, { recursive: true })
  const config = await (dimension === '2d'
    ? load2dFixture()
    : scenario === 'hybrid'
      ? loadHybridFixture()
      : scenario === 'voxel'
        ? loadVoxelFixture()
        : load3dFixture())
  if (qualificationKernelHash && qualificationKernelHash !== config.kernelHash)
    throw new Error('Artefato alterado entre cenários de qualificação.')
  qualificationKernelHash = config.kernelHash
  const rules = validateRules(config.rules)
  if (!rules.ok) throw new Error('Fixture de replay inválida.')
  const canonical = canonicalRulesBytes(rules.value)
  const plan: ReplayPlan = {
    init: {
      version: 1,
      kernelHash: config.kernelHash,
      rulesHash: await sha256(canonical),
      rules: new TextDecoder().decode(canonical),
      seed: config.seed,
      players: [...config.players],
      hostSlot: config.hostSlot,
      simulationId: config.simulationId,
    },
    frames:
      dimension === '2d'
        ? replay2dInputs
        : scenario === 'hybrid'
          ? replayHybridInputs
          : scenario === 'voxel'
            ? replayVoxelInputs
            : replay3dInputs,
    checkpoints: dimension === '2d' ? [15, 300, 1001] : [15, 900, 3001],
    tickFuel: limits.kernelTickFuel,
    setupFuel: limits.kernelSetupFuel,
    memoryBytes: KERNEL_ABI.memoryBytes,
    prediction: scenario === 'race',
  }
  const kernelPath = resolve(directory, 'kernel.wasm'),
    planPath = resolve(directory, 'plan.json')
  await Promise.all([
    writeFile(kernelPath, config.kernelBytes),
    writeFile(planPath, JSON.stringify(plan)),
  ])
  const baseline = await replay(plan, config.kernelBytes)
  console.log(JSON.stringify({ host: 'bun', ticks: baseline.ticks, tickP95Ms: baseline.tickP95Ms }))
  const bundle = await Bun.build({
    entrypoints: [resolve(import.meta.dir, '../tests/parity-harness.ts')],
    target: 'browser',
  })
  if (!bundle.success || bundle.outputs.length !== 1)
    throw new Error('Falha ao compilar o replay para navegadores.')
  const javascript = await bundle.outputs[0]!.text()
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    fetch(request) {
      switch (new URL(request.url).pathname) {
        case '/':
          return new Response(
            '<!doctype html><meta charset="utf-8"><title>Replay Multiplayer sintético</title><script type="module" src="/replay.js"></script>',
            { headers: { 'content-type': 'text/html' } },
          )
        case '/replay.js':
          return new Response(javascript, { headers: { 'content-type': 'text/javascript' } })
        case '/kernel.wasm':
          return new Response(config.kernelBytes.slice(), {
            headers: { 'content-type': 'application/wasm' },
          })
        case '/plan.json':
          return Response.json(plan)
        default:
          return new Response('Not found', { status: 404 })
      }
    },
  })
  async function run(args: string[]): Promise<void> {
    const child = Bun.spawn(args, {
      cwd: root,
      env: process.env,
      stdout: 'inherit',
      stderr: 'inherit',
    })
    const deadline = setTimeout(() => child.kill(), 300_000)
    try {
      if ((await child.exited) !== 0) throw new Error('A qualificação de paridade falhou.')
    } finally {
      clearTimeout(deadline)
    }
  }
  const browsersPath = resolve(directory, 'browsers.json'),
    pythonPath = resolve(directory, 'python.json')
  try {
    await run([
      'node',
      resolve(import.meta.dir, 'parity-browsers.mjs'),
      server.url.href,
      browsersPath,
    ])
  } finally {
    await server.stop(true)
  }
  await run([
    process.env.MULTIPLAYER_PARITY_PYTHON ?? 'python',
    resolve(import.meta.dir, 'replay.py'),
    kernelPath,
    planPath,
    pythonPath,
  ])
  const traces: Record<string, ParityTrace> = {
    bun: { ...baseline, runtimeVersion: Bun.version },
    ...JSON.parse(await readFile(browsersPath, 'utf8')),
    wasmtime: JSON.parse(await readFile(pythonPath, 'utf8')),
  }
  if (Object.keys(traces).sort().join(',') !== 'bun,chromium,firefox,wasmtime,webkit')
    throw new Error('A qualificação exige os cinco hosts certificados, sem omissões.')
  for (const [host, trace] of Object.entries(traces)) {
    if (trace.ticks !== 10_000 || trace.hashes.length !== 10_000)
      throw new Error(`${host}: replay incompleto.`)
    for (let i = 0; i < baseline.hashes.length; i++) {
      if (trace.hashes[i] !== baseline.hashes[i])
        throw new Error(`${host}: divergência no tick ${i + 1}.`)
    }
    if (JSON.stringify(trace.checkpointHashes) !== JSON.stringify(baseline.checkpointHashes))
      throw new Error(`${host}: checkpoint divergente.`)
    if (
      JSON.stringify(trace.predictionHashes) !== JSON.stringify(baseline.predictionHashes) ||
      trace.predictionHashes.length !== (plan.prediction ? 10_000 : 0)
    )
      throw new Error(`${host}: previsão divergente ou incompleta.`)
  }
  const report = {
    dimension,
    scenario,
    kernelHash: config.kernelHash,
    rulesHash: plan.init.rulesHash,
    ticks: baseline.ticks,
    hosts: Object.keys(traces),
    traceHash: await sha256(new TextEncoder().encode(baseline.hashes.join('\n'))),
    checkpointHashes: baseline.checkpointHashes,
    predictionTraceHash: plan.prediction
      ? await sha256(new TextEncoder().encode(baseline.predictionHashes.join('\n')))
      : null,
    measurements: Object.fromEntries(
      Object.entries(traces).map(([host, trace]) => {
        const {
          hashes: _hashes,
          checkpointHashes: _checkpoints,
          predictionHashes: _prediction,
          ...measurements
        } = trace
        return [host, measurements]
      }),
    ),
  }
  await writeFile(resolve(directory, 'report.json'), `${JSON.stringify(report, null, 2)}\n`)
  console.log(JSON.stringify(report))
}
if (!requestedScenario || requestedScenario === 'race') await qualifyScenario('race')
if (dimension === '3d')
  for (const scenario of ['voxel', 'hybrid'] as const)
    if (!requestedScenario || requestedScenario === scenario) await qualifyScenario(scenario)
