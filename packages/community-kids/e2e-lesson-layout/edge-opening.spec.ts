import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

// Synthetic local-server fixture on the GitHub Windows runner. No accounts or production writes.
test('Edge Windows: abertura do Estúdio', async ({ browser }, info) => {
  test.skip(!process.env.EDGE_OPENING, 'Dedicated remote Windows qualification only')
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: Number(process.env.BOOK_DPR ?? 1),
  })
  try {
    const page = await context.newPage()
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    const started = Date.now()
    await page.goto(`${info.project.use.baseURL}/?workspace-lifetime=hidden`)
    await expect(page.locator('.blocklyWorkspace .sz_val_number').first()).toBeVisible({
      timeout: 60000,
    })
    const firstWorkspaceMs = Date.now() - started
    const project = await page.evaluate(() => window.lessonWorkspaceLifetime?.snapshot())
    expect(project?.startCount).toBe(1)
    expect(project?.script).toContain('17')
    expect(project?.hasBlocks).toBe(true)
    expect(errors).toEqual([])
    const result = {
      firstWorkspaceMs,
      browserVersion: browser.version(),
      userAgent: await page.evaluate(() => navigator.userAgent),
      dpr: process.env.BOOK_DPR,
      channel: process.env.LESSON_LAYOUT_CHANNEL,
      navigation: await page.evaluate(() =>
        performance.getEntriesByType('navigation').map((e) => e.toJSON()),
      ),
      limitation:
        'Synthetic bundled fixture; excludes production authentication, network and account loading.',
    }
    await writeFile(info.outputPath('studio-opening.json'), JSON.stringify(result, null, 2))
    await page.screenshot({ path: info.outputPath('studio.png') })
  } finally {
    await context.close()
  }
})
