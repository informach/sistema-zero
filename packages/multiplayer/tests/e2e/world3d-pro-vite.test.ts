import { afterAll, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildWorld3dCaptureDocument } from '@sistemazero/studio/multiplayer-saved-project'
import { createBlankProjectSnapshot } from '../../../studio/src/core/blankProject'
import { convertClassicToProTree } from '../../../studio/src/state/convertToPro'
import { onlineFamilyProject } from '../../../studio/tests/multiplayer/fixtures'
import { trustedPackageJson, trustedViteConfig } from '../../../studio-runtime/src/contracts'
import {
  readWorld3dMapReport,
  readWorld3dMapRequest,
  WORLD3D_MAP_LIMITS,
} from '../../../studio-runtime/src/world3d-map'

/**
 * MP-44 (31/12/2026): a foto do Mundo 3D do Pro COMPILADA, de ponta a ponta, com o que a imagem do
 * studio-runtime leva: o serviço de salas monta a árvore do Pro da foto (`proBuild`) de um Mundo 3D
 * com o React no placar (a execução leve não o monta), o parser real da rota a confere, o Vite da
 * imagem (`studio-runtime/runtime/node_modules`) a compila com o `package.json` e o `vite.config`
 * confiáveis, e o driver real (`runtime/world3d-map.mjs`, modo `pro`) fotografa o `dist/` num
 * Chromium sem rede. É o que a rota do Worker faz no contêiner (`compileWorld3dProBuild`).
 *
 * Roda no job `multiplayer-online-browser`, que instala o executor da imagem fora dela
 * (`SZ_WORLD3D_PRO_VITE=1`); sem ele, fica de fora.
 */
const runtime = fileURLToPath(new URL('../../../studio-runtime/runtime/', import.meta.url))
const enabled =
  process.env.SZ_WORLD3D_PRO_VITE === '1' && existsSync(join(runtime, 'node_modules/vite'))
const NONCE = '0123456789abcdef0123456789abcdef'
const roots: string[] = []
afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })))
})

/** O Mundo 3D da sala pela conversão real, com o React num placar da criança depois do motor. */
async function worldWithReact() {
  const classic = onlineFamilyProject('cooperative', 'world-3d')
  classic.files['index.html'] = createBlankProjectSnapshot(classic.id, classic.name).files[
    'index.html'
  ]
  classic.files['script.js'] += `
window.eu = SZWorld3D.person('#f97316', 'bone');
mp.bindPlayer(window.eu, mp.myPlayer());
mp.usePlayerControls(window.eu);
mp.followPlayer(window.eu);
SZWorld3D.start();
`
  const tree = await convertClassicToProTree({
    ...classic,
    ir: null,
    blocksState: null,
    extraFiles: [],
  } as never)
  const manifest = tree['package.json']
  const index = tree['index.html']
  if (manifest?.kind !== 'file' || index?.kind !== 'file')
    throw new Error('A conversão não escreveu o package.json e o index.html.')
  const dependencies = JSON.parse(manifest.content) as { dependencies?: Record<string, string> }
  dependencies.dependencies = {
    ...dependencies.dependencies,
    react: '19.2.0',
    'react-dom': '19.2.0',
  }
  tree['package.json'] = { kind: 'file', content: JSON.stringify(dependencies, null, 2) }
  tree['src/placar.js'] = {
    kind: 'file',
    content: `import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
const lugar = document.createElement('div')
document.body.appendChild(lugar)
createRoot(lugar).render(createElement('p', null, 'Mundo da família'))
`,
  }
  tree['index.html'] = {
    kind: 'file',
    content: index.content.replace(
      '</body>',
      '<script type="module" src="/src/placar.js"></script>\n</body>',
    ),
  }
  return {
    ...classic,
    kind: 'pro',
    mode: 'code',
    tree,
    proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
    files: { 'index.html': '', 'style.css': '', 'script.js': '' },
    extraFiles: [],
  }
}

async function run(command: string[], cwd: string, timeoutMs: number) {
  const child = Bun.spawn(command, { cwd, stdout: 'pipe', stderr: 'pipe', env: { ...process.env } })
  const timer = setTimeout(() => child.kill(), timeoutMs)
  const code = await child.exited
  clearTimeout(timer)
  const output = `${await new Response(child.stdout).text()}\n${await new Response(child.stderr).text()}`
  if (code !== 0) throw new Error(`${command.join(' ')} saiu com ${code}:\n${output.slice(-4000)}`)
  return output
}

;(enabled ? test : test.skip)(
  'a árvore do Pro da foto, com o React, compila no Vite da imagem e o driver devolve o mapa do mundo',
  async () => {
    const built = await buildWorld3dCaptureDocument(await worldWithReact(), NONCE)
    if (built.proBuild === undefined) throw new Error('O Pro com o React vai ao compilador.')
    const request = await readWorld3dMapRequest({
      requestId: `mundo3d-${NONCE}`,
      projectHash: built.projectHash,
      nonce: NONCE,
      proBuild: built.proBuild,
    })
    if (request.kind !== 'pro') throw new Error('O pedido deveria ser do Pro.')
    const { build } = request
    const root = await mkdtemp(join(tmpdir(), 'sz-world3d-pro-'))
    roots.push(root)
    for (const [path, content] of Object.entries(build.files)) {
      await mkdir(dirname(join(root, path)), { recursive: true })
      await writeFile(join(root, path), content)
    }
    for (const [path, entry] of Object.entries(build.binaries ?? {})) {
      await mkdir(dirname(join(root, path)), { recursive: true })
      await writeFile(join(root, path), Buffer.from(entry.base64, 'base64'))
    }
    await writeFile(
      join(root, 'package.json'),
      trustedPackageJson(build.templateId, build.dependencies),
    )
    await writeFile(
      join(root, 'vite.config.mjs'),
      trustedViteConfig(build.templateId, build.dependencies),
    )
    await symlink(join(runtime, 'node_modules'), join(root, 'node_modules'), 'dir')
    await run(
      [
        'node',
        join(runtime, 'node_modules/vite/bin/vite.js'),
        'build',
        '--config',
        './vite.config.mjs',
        '--configLoader',
        'native',
      ],
      root,
      WORLD3D_MAP_LIMITS.proBuildTimeoutMs,
    )
    // O React e o motor foram juntados pelo Vite; nada sai para a rede na foto.
    for (const file of ['world3d-map.mjs', 'check-javascript-modules.mjs'])
      await writeFile(join(root, file), await readFile(join(runtime, file), 'utf8'))
    await writeFile(
      join(root, 'world3d-options.json'),
      JSON.stringify({
        mode: 'pro',
        nonce: NONCE,
        worldReadyMs: WORLD3D_MAP_LIMITS.worldReadyMs,
        deadlineMs: WORLD3D_MAP_LIMITS.runTimeoutMs - 5_000,
      }),
    )
    await run(['node', join(root, 'world3d-map.mjs')], root, WORLD3D_MAP_LIMITS.runTimeoutMs)
    const report = readWorld3dMapReport(await readFile(join(root, 'world3d-result.json'), 'utf8'))
    expect(report?.ok).toBe(true)
    if (!report?.ok) throw new Error(`A foto não saiu: ${JSON.stringify(report)}`)
    const map = JSON.parse(report.map) as { version?: unknown; colliders?: unknown[] }
    expect(map.version).toBe(1)
    expect(Array.isArray(map.colliders)).toBe(true)
  },
  240_000,
)
