import { resolve } from 'node:path'

const packageRoot = resolve(import.meta.dir, '..')
async function run(args: string[]): Promise<void> {
  const child = Bun.spawn(args, { cwd: packageRoot, stdout: 'inherit', stderr: 'inherit' })
  if ((await child.exited) !== 0) throw new Error('A conferência dos contratos não passou.')
}
await run([process.execPath, 'scripts/gen-bindings.ts', '--check'])
await run([process.execPath, 'test', 'tests/rule-wire.test.ts'])
await run(['python', '-m', 'unittest', 'python.test_wire', '-v'])
await run([
  'docker',
  'build',
  '--quiet',
  '--file',
  'Dockerfile.toolchain',
  '--tag',
  'sistemazero-multiplayer-toolchain:rust-1.100.1-bun-1.3.11',
  '.',
])
await run([
  'docker',
  'run',
  '--rm',
  '--mount',
  `type=bind,source=${packageRoot},target=/workspace,readonly`,
  '--mount',
  'type=volume,target=/targets',
  '--mount',
  'type=volume,source=sz-multiplayer-cargo-registry-v1,target=/opt/rust/cargo/registry',
  '--env',
  'CARGO_TARGET_DIR=/targets',
  'sistemazero-multiplayer-toolchain:rust-1.100.1-bun-1.3.11',
  'test',
  '--locked',
  '--manifest-path',
  'native/Cargo.toml',
])
