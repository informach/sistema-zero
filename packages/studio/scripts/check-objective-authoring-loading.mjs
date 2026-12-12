import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { access, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright-core'

// Real component, evaluator and browser. Run only on GitHub, never on the local PC.
const [outputPath] = process.argv.slice(2)
if (!outputPath || !process.env.SZ_CHECK_CHROMIUM)
  throw new Error('Pass an output JSON path and the qualified SZ_CHECK_CHROMIUM executable')
await access(process.env.SZ_CHECK_CHROMIUM)
const root = path.resolve(import.meta.dir, '../../..')
const scratch = await mkdtemp(path.join(tmpdir(), 'sz-objective-authoring-'))
const entry = path.join(root, 'packages/admin/src/__objective-authoring-qa.tsx')
const source = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { SectionCompletionEditor } from './components/editor/section-completion-editor'
import { objectiveProject, objectiveWorkspace, objectiveSectionId, otherObjectiveSectionId } from '../tests/fixtures/section-objective-examples'
const initial = objectiveProject()
const code = 'for (let minhaContagem = 0; minhaContagem < 3; minhaContagem++) {}'
const solution = objectiveProject({ ir: { js: [{ type: 'rawJS', code }] }, files: { 'index.html': '', 'style.css': '', 'script.js': code } })
const original = objectiveWorkspace(initial, solution)
let workspace = original
let sectionId = objectiveSectionId
const componentRoot = createRoot(document.getElementById('root'))
const completion = { version: 1, blockIds: [], projectChecks: [{ id: 'loop', label: 'Crie uma repetição', rule: { type: 'usesLoop' } }] }
const render = () => componentRoot.render(<SectionCompletionEditor value={completion} candidates={[]} hasStudio workspace={workspace} sectionId={sectionId} onChange={() => {}} />)
globalThis.objectiveQa = {
  change(mode) {
    if (mode === 'workspace') workspace = objectiveWorkspace(initial, objectiveProject())
    if (mode === 'section') sectionId = otherObjectiveSectionId
    if (mode === 'unmount') componentRoot.unmount()
    else render()
  },
  unchanged() { return JSON.stringify(original) === before },
}
const before = JSON.stringify(original)
render()
`
const build = await Bun.build({
  entrypoints: [entry],
  files: { [entry]: source },
  outdir: scratch,
  target: 'browser',
  format: 'esm',
  splitting: true,
  minify: true,
  metafile: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  throw: false,
})
if (!build.success) throw new AggregateError(build.logs, 'The real authoring UI did not build')
const entryArtifact = build.outputs.find(
  (output) => output.kind === 'entry-point' && output.path.endsWith('.js'),
)
const evaluatorOutput = Object.entries(build.metafile?.outputs ?? {}).find(([, output]) =>
  output.entryPoint?.endsWith('/lib/objectives-test.ts'),
)
if (!entryArtifact || !evaluatorOutput)
  throw new Error('The browser qualification needs an entry and a distinct evaluator chunk')
const urlPath = (file) => `/${path.relative(scratch, path.resolve(file)).split(path.sep).join('/')}`
const evaluatorPath = urlPath(path.resolve(scratch, evaluatorOutput[0]))
const artifacts = new Map(build.outputs.map((output) => [urlPath(output.path), output]))
const html = `<!doctype html><html><body><div id="root"></div><script type="module" src="${urlPath(entryArtifact.path)}"></script></body></html>`
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch(request) {
    const pathname = new URL(request.url).pathname
    if (pathname === '/') return new Response(html, { headers: { 'Content-Type': 'text/html' } })
    const artifact = artifacts.get(pathname)
    return artifact ? new Response(artifact) : new Response('Not found', { status: 404 })
  },
})
const browser = await chromium.launch({
  executablePath: process.env.SZ_CHECK_CHROMIUM,
  headless: true,
  args: ['--no-sandbox'],
})
const receipts = []
const timeout = async (promise) => {
  let timer
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('The evaluator request did not arrive')), 10_000)
      }),
    ])
  } finally {
    clearTimeout(timer)
  }
}
try {
  for (const change of ['same', 'workspace', 'section', 'unmount']) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const requested = Promise.withResolvers()
    const release = Promise.withResolvers()
    let evaluatorRequests = 0
    let executionRequests = 0
    await page.route(
      (url) => url.pathname.startsWith('/api/'),
      async (route) => {
        executionRequests++
        await route.abort()
      },
    )
    await page.route(
      (url) => url.pathname === evaluatorPath,
      async (route) => {
        evaluatorRequests++
        requested.resolve()
        await release.promise
        await route.continue()
      },
    )
    try {
      await page.goto(`http://127.0.0.1:${server.port}/`)
      const button = page.getByRole('button', { name: 'Testar agora', exact: true })
      await button.waitFor()
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      assert.equal(evaluatorRequests, 0, 'Opening the controls must not fetch the evaluator')
      await button.click()
      await timeout(requested.promise)
      await page.getByText('Preparando a conferência do projeto…', { exact: true }).waitFor()
      await page.evaluate((mode) => globalThis.objectiveQa.change(mode), change)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      const response = page.waitForResponse(
        (item) => new URL(item.url()).pathname === evaluatorPath,
      )
      release.resolve()
      await response
      if (change === 'same') await page.getByText(/gabarito cumpre/).waitFor()
      if (change === 'workspace') await page.getByText(/gabarito falta/).waitFor()
      if (change === 'section') await page.getByText(/gabarito sem gabarito/).waitFor()
      if (change === 'unmount') {
        await page.evaluate(
          () =>
            new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        assert.equal(await page.locator('#root').textContent(), '')
      }
      if (change !== 'same')
        assert.ok(!(await page.locator('body').textContent()).includes('gabarito cumpre'))
      assert.equal(evaluatorRequests, 1)
      assert.equal(executionRequests, 0)
      assert.equal(await page.evaluate(() => globalThis.objectiveQa.unchanged()), true)
      assert.deepEqual(errors, [])
      receipts.push({
        change,
        evaluatorRequests,
        executionRequests,
        originalUnchanged: true,
        pageErrors: errors,
        passed: true,
      })
    } finally {
      release.resolve()
      await context.close()
    }
  }
} finally {
  await browser.close()
  await server.stop(true)
}
await mkdir(path.dirname(path.resolve(outputPath)), { recursive: true })
await writeFile(
  outputPath,
  `${JSON.stringify({ version: 1, source: execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), bun: Bun.version, receipts, limitations: ['Real Chromium and compiled component/evaluator; not a Next deployment or a latency benchmark.', 'Chunk fetch failure/retry must additionally be qualified with the final Next loader before release.'] }, null, 2)}\n`,
)
console.log(`Objective authoring Chromium: ${receipts.length} scenarios passed`)
