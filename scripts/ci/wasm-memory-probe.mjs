// Diagnostic only. Uses the exact certified artifact, without changing its ABI or required tests.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

const mode = process.argv[2]
if (!['microtasks', 'turns'].includes(mode)) throw new Error('Expected microtasks or turns')
const bytes = readFileSync('.cache/multiplayer-sim/multiplayer_sim.wasm'),
  module = await WebAssembly.compile(bytes),
  runtime = process.versions.bun ? `bun-${process.versions.bun}` : `node-${process.versions.node}`
if (WebAssembly.Module.imports(module).length) throw new Error('Unexpected host imports')
const collect = () => {
  if (globalThis.Bun) globalThis.Bun.gc(true)
  else if (globalThis.gc) globalThis.gc()
  else throw new Error('GC must be explicitly available for this measurement')
}
const native = () =>
  Object.fromEntries(
    readFileSync('/proc/self/status', 'utf8')
      .split('\n')
      .filter((line) => /^(VmSize|VmRSS|VmPeak|Threads):/.test(line))
      .map((line) => line.split(/:\s+/)),
  )
console.log(
  JSON.stringify({
    runtime,
    mode,
    sha256: createHash('sha256').update(bytes).digest('hex'),
    limits: readFileSync('/proc/self/limits', 'utf8')
      .split('\n')
      .filter((line) => /address space|resident set|data size/.test(line)),
  }),
)
let live = [],
  created = 0
let abiParameterCount = 0
async function renew() {
  live = []
  const next = []
  for (let index = 0; index < 5; index++) {
    const instance = await WebAssembly.instantiate(module),
      memory = instance.exports.memory
    if (!(memory instanceof WebAssembly.Memory) || memory.buffer.byteLength !== 32 * 1024 * 1024)
      throw new Error('Unexpected kernel memory geometry')
    for (const entry of WebAssembly.Module.exports(module)) {
      if (entry.kind !== 'function') continue
      const fn = instance.exports[entry.name]
      if (typeof fn !== 'function') throw new Error('Unexpected ABI function')
      abiParameterCount += fn.length
      if (entry.name === 'sz_abi_version' || entry.name === 'sz_dimension_mask') {
        if (!Number.isInteger(fn())) throw new Error('Invalid ABI constant')
      }
    }
    // Only the memory allocator is exercised: do not call kernel functions after this write.
    new Uint8Array(memory.buffer).fill(1)
    // Compare the loader's forbidden-growth check against the previous plain-allocation probe.
    let fixed = false
    try {
      memory.grow(1)
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      fixed = true
    }
    if (!fixed) throw new Error('The qualified memory unexpectedly grew')
    next.push(instance)
    created++
  }
  live = next
}
try {
  for (let cycle = 0; cycle < 120; cycle++) {
    await renew()
    // Controlled event-loop comparison, without sleeps, retries or production GC changes.
    if (mode === 'turns') await new Promise((resolve) => setImmediate(resolve))
    collect()
    if (cycle % 10 === 0)
      console.log(
        JSON.stringify({
          runtime,
          mode,
          cycle,
          created,
          live: live.length,
          memory: process.memoryUsage(),
          native: native(),
        }),
      )
  }
  console.log(
    JSON.stringify({
      runtime,
      mode,
      passed: true,
      forbiddenGrowth: true,
      abiParameterCount,
      created,
      memory: process.memoryUsage(),
      native: native(),
    }),
  )
} catch (error) {
  console.log(
    JSON.stringify({
      runtime,
      mode,
      passed: false,
      created,
      memory: process.memoryUsage(),
      native: native(),
      error: error instanceof Error ? { name: error.name, message: error.message } : String(error),
    }),
  )
  throw error
}
