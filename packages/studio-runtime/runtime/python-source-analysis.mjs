import fs from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'
import {
  createPythonSourceBrowserResources,
  installPythonBrowserResourceRoutes,
} from './python-browser-resources.mjs'
import {
  STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS,
  verifyStudioPythonSourceBatchReport,
} from './python-source-analysis.generated.mjs'

// Trusted compile-only collector. Original project SDKs are metadata, never loaded.
// Author sources are data in a private map, never script tags or Python imports.
const root = process.cwd()
const bytes = await fs.readFile(path.join(root, 'python-source-analysis-options.json'))
if (bytes.byteLength > STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.optionsBytes)
  throw new Error('Source analysis options exceed the limit')
const options = JSON.parse(bytes.toString('utf8'))
const configuration = await createPythonSourceBrowserResources(root, options)
const { resources, parent, runtime, runtimePrefix, request } = configuration
resources.set(`${parent}/`, {
  bytes: Buffer.from(
    `<!doctype html><html><head><meta charset="utf-8"><title>Private Python source analysis</title><script type="module" src="${runtime}${runtimePrefix}source-analysis.mjs"></script></head><body></body></html>`,
  ),
  type: 'text/html; charset=utf-8',
})
let browser
const deadline = setTimeout(() => {
  console.error('STUDIO_PYTHON_SOURCE_ANALYSIS_TIMEOUT')
  process.exit(1)
}, 110_000)
try {
  browser = await chromium.launch({ headless: true, timeout: 15_000 })
  const context = await browser.newContext({ acceptDownloads: false })
  await installPythonBrowserResourceRoutes(context, configuration)
  const page = await context.newPage()
  const errors = []
  let analysisFrames = 0
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 2000)))
  page.on('framenavigated', (frame) => {
    if (frame.url().startsWith(`${runtime}${runtimePrefix}analysis.html`)) analysisFrames++
  })
  await page.goto(`${parent}/`, { timeout: 15_000 })
  await page.waitForFunction(() => Reflect.has(globalThis, '__studioPythonSourceAnalysis'), null, {
    timeout: STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.deadlineMs,
  })
  const result = await page.evaluate(() => Reflect.get(globalThis, '__studioPythonSourceAnalysis'))
  if (result?.ok !== true || errors.length || page.frames().length !== 1 || analysisFrames !== 1)
    throw new Error(
      result?.message ??
        errors[0] ??
        'Private Python batch did not close its single compiler session',
    )
  const report = await verifyStudioPythonSourceBatchReport(result.report, request)
  const text = JSON.stringify(report)
  if (Buffer.byteLength(text) > STUDIO_PYTHON_SOURCE_ANALYSIS_LIMITS.reportBytes)
    throw new Error('Private compiler report exceeds the limit')
  await fs.writeFile(path.join(root, 'python-source-analysis-result.json'), text, { flag: 'wx' })
  console.log(
    JSON.stringify({
      ok: true,
      inputs: report.inputs.length,
      analysisFrames,
      compilation: report.compilation,
    }),
  )
} finally {
  clearTimeout(deadline)
  await browser?.close()
}
