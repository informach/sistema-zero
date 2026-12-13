import fs from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'
import {
  createPythonBrowserResources,
  installPythonBrowserResourceRoutes,
  pythonBrowserParentConnectSources,
} from './python-browser-resources.mjs'
import {
  canonicalJson,
  PYTHON_SDK_SERVICE_LIMITS as limits,
  prepareStudioPythonSdkCuration,
  studioPythonPlayerPage,
  verifyStudioPythonDeployment,
  verifyStudioPythonSdkRequest,
} from './python-sdk-curation.generated.mjs'

// Only the trusted host may materialize this SDK-only operation. No learner/model
// sources, expected answers or caller-defined probes belong to its input.
const root = process.cwd()
const input = await fs.readFile(path.join(root, 'python-sdk-curation-options.json'))
if (input.length > limits.requestBytes + 512 * 1024) throw new Error('Excessive SDK-only options')
const options = JSON.parse(input.toString('utf8'))
const request = await verifyStudioPythonSdkRequest(options.request)
const deployment = await verifyStudioPythonDeployment(options.runtimeDeployment)
const plan = await prepareStudioPythonSdkCuration({
  target: request.target,
  imports: request.imports,
  runtimeFeatures: deployment.distribution.features,
  bootstrapProjectId: options.payload.snapshot.projectId,
})
if (canonicalJson(plan.snapshot) !== canonicalJson(options.payload.snapshot))
  throw new Error('SDK bootstrap metadata changed')
const configuration = await createPythonBrowserResources(root, options)
const { resources, parent, runtime, runtimePrefix } = configuration
const template = studioPythonPlayerPage(options.runtimeManifestSha256, {
  runtimeDirectoryURL: runtime + runtimePrefix,
  bootstrap: 'playtest',
})
for (const [name, bytes, type] of [
  ['', Buffer.from(template.html), 'text/html; charset=utf-8'],
  ['player.css', Buffer.from(template.css), 'text/css; charset=utf-8'],
  ['payload.json', Buffer.from(JSON.stringify(options.payload)), 'application/json'],
  ['playtest-recipe.json', Buffer.from(JSON.stringify(plan.recipe)), 'application/json'],
])
  resources.set(`${parent}/${name}`, { bytes, type })
const timer = setTimeout(() => {
  console.error('PYTHON_SDK_CURATION_DEADLINE')
  process.exit(1)
}, limits.runnerMs)
let browser
try {
  browser = await chromium.launch({ headless: true, timeout: 15000 })
  const context = await browser.newContext({ acceptDownloads: false })
  await installPythonBrowserResourceRoutes(
    context,
    configuration,
    `default-src 'none'; script-src ${runtime}${runtimePrefix}; style-src 'self'; connect-src ${pythonBrowserParentConnectSources(configuration)}; frame-src ${runtime}${runtimePrefix}; worker-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'`,
  )
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => {
    if (errors.length < 20) errors.push(error.message.slice(0, 2000))
  })
  await page.goto(`${parent}/`, { timeout: 15000 })
  await page.waitForFunction(
    (loop) => {
      const view = globalThis.__studioPythonPlaytest?.view()
      return view && (view.errors.length || (loop ? view.started : view.state === 'completed'))
    },
    plan.snapshot.configuration.extensions.some((extension) => extension.id === 'python-pgzero'),
    { timeout: 30000 },
  )
  const initial = await page.evaluate(() => globalThis.__studioPythonPlaytest.view())
  if (!initial.ready || initial.errors.length) throw new Error('SDK bootstrap did not complete')
  await page.waitForTimeout(plan.recipe.observeMs)
  const observe = (probe) =>
    page.evaluate((probe) => globalThis.__studioPythonPlaytest.observe(probe), probe)
  const header = (await observe(plan.headerProbe)).observation
  const pages = []
  let pageProbes
  try {
    pageProbes = plan.pageProbes(header)
  } catch (error) {
    // SDK-only evidence: no learner/reference source is present in this process.
    // Preserve the bounded native failure before validation refuses the header.
    await fs.writeFile(
      path.join(root, 'python-sdk-curation-diagnostic.json'),
      JSON.stringify({ phase: 'header', imports: request.imports, header, errors }),
      { flag: 'wx', mode: 0o600 },
    )
    throw error
  }
  for (const probe of pageProbes) pages.push((await observe(probe)).observation)
  const stopped = await page.evaluate(() => globalThis.__studioPythonPlaytest.finish())
  if (errors.length || page.frames().length !== 1)
    throw new Error('SDK bootstrap did not stop cleanly')
  const result = { header, pages, execution: stopped.report }
  await plan.verify(result)
  const bytes = Buffer.from(JSON.stringify(result))
  if (bytes.length > limits.rawReportBytes) throw new Error('SDK-only report exceeds the limit')
  await fs.writeFile(path.join(root, 'python-sdk-curation-result.json'), bytes, {
    flag: 'wx',
    mode: 0o600,
  })
} finally {
  clearTimeout(timer)
  if (browser) await browser.close()
}
