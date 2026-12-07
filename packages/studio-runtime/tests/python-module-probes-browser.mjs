// QA entry point mounted only by the remote smoke; never copied into a production image.
import fs from 'node:fs/promises'
import { chromium } from '/opt/sz-runtime/node_modules/playwright-core/index.mjs'
import {
  createPythonBrowserResources,
  installPythonBrowserResourceRoutes,
  pythonBrowserParentConnectSources,
} from '/opt/sz-runtime/python-browser-resources.mjs'
import { studioPythonPlayerPage } from '/opt/sz-runtime/python-playtest.generated.mjs'

const options = JSON.parse(await fs.readFile('options.json', 'utf8'))
const configuration = await createPythonBrowserResources(process.cwd(), options)
const { resources, parent, runtime, runtimePrefix } = configuration
const template = studioPythonPlayerPage(options.runtimeManifestSha256, {
  runtimeDirectoryURL: runtime + runtimePrefix,
  bootstrap: 'playtest',
})
const recipe = { version: 1, mission: true, capture: false, observeMs: 250 }
for (const [name, bytes, type] of [
  ['', Buffer.from(template.html), 'text/html; charset=utf-8'],
  ['player.css', Buffer.from(template.css), 'text/css; charset=utf-8'],
  ['payload.json', Buffer.from(JSON.stringify(options.payload)), 'application/json'],
  ['playtest-recipe.json', Buffer.from(JSON.stringify(recipe)), 'application/json'],
])
  resources.set(`${parent}/${name}`, { bytes, type })
const browser = await chromium.launch({ headless: true, timeout: 15_000 })
try {
  const context = await browser.newContext({ acceptDownloads: false })
  await installPythonBrowserResourceRoutes(
    context,
    configuration,
    `default-src 'none'; script-src ${runtime}${runtimePrefix}; style-src 'self'; connect-src ${pythonBrowserParentConnectSources(configuration)}; frame-src ${runtime}${runtimePrefix}; worker-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'`,
  )
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message.slice(0, 2000)))
  await page.goto(`${parent}/`, { timeout: 15_000 })
  await page.waitForFunction(
    () => {
      const view = globalThis.__studioPythonPlaytest?.view()
      return view && (view.state === 'completed' || view.errors.length)
    },
    null,
    { timeout: 30_000 },
  )
  const initial = await page.evaluate(() => globalThis.__studioPythonPlaytest.view())
  if (!initial.ready || initial.errors.length) throw new Error(JSON.stringify(initial))
  const observations = []
  for (const probe of options.probes) {
    try {
      const result = await page.evaluate(
        (probe) => globalThis.__studioPythonPlaytest.observe(probe),
        probe,
      )
      observations.push({ status: 'observed', result })
    } catch (error) {
      observations.push({ status: 'technical', error: error.message.slice(0, 2000) })
      break
    }
  }
  const result = await page.evaluate(() => globalThis.__studioPythonPlaytest.finish())
  if (errors.length || page.frames().length !== 1) throw new Error(JSON.stringify(errors))
  await fs.writeFile('result.json', JSON.stringify({ observations, report: result.report }), {
    flag: 'wx',
  })
} finally {
  await browser.close()
}
