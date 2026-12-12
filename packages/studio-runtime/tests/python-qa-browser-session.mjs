// Shared remote QA plumbing. This file is never copied into a production image.
import { chromium } from '/opt/sz-runtime/node_modules/playwright-core/index.mjs'
import {
  createPythonBrowserResources,
  installPythonBrowserResourceRoutes,
  pythonBrowserParentConnectSources,
} from '/opt/sz-runtime/python-browser-resources.mjs'
import { studioPythonPlayerPage } from '/opt/sz-runtime/python-playtest.generated.mjs'

export async function runPythonQaSession(options, proof, waitCompleted = true) {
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
  const browser = await chromium.launch({ headless: true, timeout: 15000 })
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
    await page.goto(`${parent}/`, { timeout: 15000 })
    await page.waitForFunction(
      (completed) => {
        const current = globalThis.__studioPythonPlaytest?.view()
        return (
          current &&
          ((completed ? current.state === 'completed' : current.started) || current.errors.length)
        )
      },
      waitCompleted,
      { timeout: 30000 },
    )
    const initial = await page.evaluate(() => globalThis.__studioPythonPlaytest.view())
    if (!initial.ready || initial.errors.length) throw new Error(JSON.stringify(initial))
    // Fulfil the authored playtest observation interval, independently of page count.
    await page.waitForTimeout(recipe.observeMs)
    const result = await proof({
      observe: (probe) =>
        page.evaluate((probe) => globalThis.__studioPythonPlaytest.observe(probe), probe),
      view: () => page.evaluate(() => globalThis.__studioPythonPlaytest.view()),
    })
    const finished = await page.evaluate(() => globalThis.__studioPythonPlaytest.finish())
    if (errors.length || page.frames().length !== 1) throw new Error(JSON.stringify(errors))
    return { ...result, report: finished.report }
  } finally {
    await browser.close()
  }
}
