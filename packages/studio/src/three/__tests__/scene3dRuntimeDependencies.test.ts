import { expect, test } from 'bun:test'
import { resolve } from 'node:path'

const root = resolve(import.meta.dir, '../../../../..')

test.each([
  'scene3dBootstrap.ts',
  'scene3dProBootstrap.ts',
])('scene loader imports only the Core modules it uses (%s)', async (entry) => {
  // A native build owns a fresh process, as the real generator does. Mixing the
  // runtime module loader and repeated native builds in one Bun test realm can
  // produce "Unexpected reading file" for already imported, valid source files.
  const source = `
      const build = await Bun.build({
        entrypoints: [${JSON.stringify(resolve(root, 'packages/studio/src/three', entry))}],
        root: ${JSON.stringify(root)}, target: 'browser', format: 'esm', splitting: false,
        minify: true, sourcemap: 'none', packages: 'bundle', env: 'disable',
        external: ['three', 'three/*'], define: { 'process.env.NODE_ENV': '"production"' }, metafile: true,
      });
      if (!build.success || !build.metafile) throw new AggregateError(build.logs);
      const meta = typeof build.metafile === 'string' ? JSON.parse(build.metafile) : build.metafile;
      console.log(JSON.stringify(Object.keys(meta.inputs)));
    `
  const child = Bun.spawn([process.execPath, '--no-env-file', '--eval', source], {
    cwd: root,
    env: {},
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 4000,
  })
  const [code, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ])
  if (code !== 0) throw new Error(`Native scene build failed: ${stderr}`)
  const decoded: unknown = JSON.parse(stdout)
  if (!Array.isArray(decoded) || !decoded.every((path) => typeof path === 'string'))
    throw new Error('Invalid scene build input report')
  const inputs = decoded.map((path) => path.replaceAll('\\', '/'))
  expect(inputs.some((path) => path.endsWith('packages/core/src/creations/index.ts'))).toBe(false)
  expect(inputs.some((path) => path.endsWith('packages/core/src/http/index.ts'))).toBe(false)
})
