import { writeFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

for (const transition of ['mode', 'layout']) {
  test(`a tarefa de um canvas descartado não apaga o projeto: ${transition}`, async ({
    page,
  }, info) => {
    await page.goto(`/?workspace-lifetime=${transition}`)
    await expect
      .poll(() => page.evaluate(() => window.lessonWorkspaceLifetime?.status().transitioned))
      .toBe(true)
    // Drain the original task and the replacement canvas's task in their native event queues.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => setTimeout(() => requestAnimationFrame(() => resolve()), 0))
        }),
    )
    const read = () =>
      page.evaluate(() => ({
        project: window.lessonWorkspaceLifetime?.snapshot(),
        status: window.lessonWorkspaceLifetime?.status(),
      }))
    await expect.poll(async () => (await read()).project?.startCount).toBe(1)
    await page.evaluate(() => window.lessonWorkspaceLifetime?.save())
    const result = await read()
    await writeFile(info.outputPath(`${transition}.json`), JSON.stringify(result))
    expect(result.project?.script).toContain('17')
    expect(result.project?.hasBlocks).toBe(true)
    expect(result.status?.disposals).toBeGreaterThan(0)
    expect(result.status?.savesAfterDisposal).toBe(0)
  })
}

test('salvar durante a revisão preserva os blocos ao voltar para compartilhar', async ({
  page,
}, info) => {
  await page.goto('/?workspace-lifetime=hidden')
  await expect(page.locator('.blocklyWorkspace .sz_val_number').first()).toBeVisible()
  const before = await page.evaluate(() => window.lessonWorkspaceLifetime?.status().disposals ?? 0)
  await page.getByRole('button', { name: 'Ir para a revisão', exact: true }).click()
  await expect
    .poll(() => page.evaluate(() => window.lessonWorkspaceLifetime?.status().disposals ?? 0))
    .toBeGreaterThan(before)
  await page.evaluate(() => window.lessonWorkspaceLifetime?.save())
  await page.getByRole('button', { name: 'Voltar para compartilhar', exact: true }).click()
  await expect(page.locator('.blocklyWorkspace .sz_val_number').first()).toBeVisible()
  const result = await page.evaluate(() => ({
    project: window.lessonWorkspaceLifetime?.snapshot(),
    status: window.lessonWorkspaceLifetime?.status(),
  }))
  await writeFile(info.outputPath('hidden.json'), JSON.stringify(result))
  expect(result.project?.startCount).toBe(1)
  expect(result.project?.script).toContain('17')
  expect(result.project?.hasBlocks).toBe(true)
  expect(result.status?.savesAfterDisposal).toBe(0)
})

for (let sample = 0; sample < Number(process.env.BOOK_SAMPLES ?? 3); sample++)
  test(`Livro 3D: primeira página, leitura e tela cheia ${sample}`, async ({ browser }, info) => {
    test.skip(!process.env.BOOK_PERFORMANCE, 'Timings require the dedicated remote instrumentation')
    // The software-GPU retina baseline also captures two full screenshots.
    // Each loading phase retains its explicit limit below; artifact capture has
    // its own budget and cannot relax the first-texture or high-resolution waits.
    test.setTimeout(180000)
    const context = await browser.newContext({
      viewport: { width: Number(process.env.BOOK_VIEWPORT ?? 1280), height: 800 },
      deviceScaleFactor: Number(process.env.BOOK_DPR ?? 1),
    })
    const proof: Record<string, unknown> = {
      policy: process.env.BOOK_POLICY,
      dpr: process.env.BOOK_DPR,
      browserVersion: browser.version(),
      phase: 'opening',
      complete: false,
    }
    try {
      const page = await context.newPage()
      const textures: Array<{ num: number; width: number; elapsedMs: number }> = []
      proof.textures = textures
      page.on('console', (m) => {
        if (m.text().startsWith('BOOK_TEXTURE:')) textures.push(JSON.parse(m.text().slice(13)))
      })
      const started = Date.now()
      await page.goto(`${info.project.use.baseURL}/?workspace-lifetime=book`)
      await expect.poll(() => textures.some((t) => t.num === 1), { timeout: 60000 }).toBe(true)
      const firstTextureMs = Date.now() - started
      proof.firstTextureMs = firstTextureMs
      proof.phase = 'initial-window'
      await expect.poll(() => textures.length, { timeout: 30000 }).toBeGreaterThanOrEqual(4)
      const firstWindowMs = Date.now() - started
      proof.firstWindowMs = firstWindowMs
      proof.phase = 'idle'
      let idleFrames: number | null = null
      if (process.env.BOOK_IDLE_PROBE) {
        // Finish page uploads and easing before measuring a stationary book.
        await page.waitForTimeout(3000)
        const before = await page.evaluate(
          () => (window as Window & { __bookFrames?: number }).__bookFrames ?? 0,
        )
        expect(before).toBeGreaterThan(0)
        await page.waitForTimeout(1200)
        const after = await page.evaluate(
          () => (window as Window & { __bookFrames?: number }).__bookFrames ?? 0,
        )
        idleFrames = after - before
        proof.idleFrames = idleFrames
        if (process.env.BOOK_POLICY === 'candidate') expect(idleFrames).toBeLessThanOrEqual(2)
        else expect(idleFrames).toBeGreaterThan(0)
      }
      proof.phase = 'turn'
      await page.getByRole('button', { name: 'Próxima página', exact: true }).click()
      await expect(page.getByText(/^2–3 de/)).toBeVisible()
      await page.waitForTimeout(700) // Virada física de 600 ms, somente para a captura visual.
      await page.screenshot({ path: info.outputPath('inline.png'), timeout: 30000 })
      const beforeFullscreen = textures.length
      const highWidth = Math.min(3072, Math.round(2048 * Number(process.env.BOOK_DPR ?? 1)))
      proof.phase = 'fullscreen'
      await page.getByRole('button', { name: 'Tela cheia', exact: true }).click()
      await expect
        .poll(
          () =>
            [2, 3].every((num) =>
              textures.slice(beforeFullscreen).some((t) => t.num === num && t.width === highWidth),
            ),
          { timeout: 30000 },
        )
        .toBe(true)
      await page.screenshot({ path: info.outputPath('fullscreen.png'), timeout: 30000 })
      proof.phase = 'reader'
      await page.getByRole('button', { name: 'Sair da tela cheia', exact: true }).click()
      await page.getByRole('button', { name: 'Ler por páginas', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Livro 3D', exact: true })).toHaveAttribute(
        'aria-pressed',
        'false',
      )
      if (process.env.BOOK_INTERACTIONS) {
        proof.phase = 'interaction-resume'
        const oldFrames = await page.evaluate(
          () => (window as Window & { __bookFrames?: number }).__bookFrames ?? 0,
        )
        await page.getByRole('button', { name: 'Livro 3D', exact: true }).click()
        await expect
          .poll(
            () =>
              page.evaluate(() => (window as Window & { __bookFrames?: number }).__bookFrames ?? 0),
            { timeout: 30000 },
          )
          .toBeGreaterThan(oldFrames)
        const read = () =>
          page.evaluate(
            () =>
              (
                window as Window & {
                  __bookProbe?: {
                    camera: number[]
                    ambient: number
                    directional: number
                    firstSheetY: number
                  }
                }
              ).__bookProbe,
          )
        await expect.poll(async () => (await read())?.camera.length, { timeout: 10000 }).toBe(4)
        const before = await read()
        expect(before).toBeDefined()
        const canvas = page.locator('canvas').first()
        const box = await canvas.boundingBox()
        expect(box).not.toBeNull()
        if (!box || !before) throw new Error('Canvas/probe missing')
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 25, { steps: 8 })
        await page.mouse.up()
        await expect
          .poll(async () => JSON.stringify((await read())?.camera), { timeout: 10000 })
          .not.toBe(JSON.stringify(before.camera))
        const brightness = page.getByRole('slider', { name: 'Brilho da página' })
        await brightness.focus()
        await brightness.press('Home')
        await brightness.press('ArrowRight')
        await expect(brightness).toHaveValue('0.55')
        await expect
          .poll(async () => (await read())?.ambient, { timeout: 10000 })
          .toBeCloseTo(2.75 * 0.55)
        await expect
          .poll(async () => (await read())?.directional, { timeout: 10000 })
          .toBeCloseTo(0.5 * 0.55)
        await page.getByRole('button', { name: 'Próxima página', exact: true }).click()
        await expect
          .poll(async () => (await read())?.firstSheetY, { timeout: 10000 })
          .toBeLessThan(-1)
        await page.screenshot({ path: info.outputPath('interactions.png'), timeout: 30000 })
        proof.interactions = await read()
      }
      const result = {
        sample,
        policy: process.env.BOOK_POLICY,
        firstTextureMs,
        firstWindowMs,
        idleFrames,
        textures,
        dpr: process.env.BOOK_DPR,
        viewport: process.env.BOOK_VIEWPORT,
        browserVersion: browser.version(),
        userAgent: await page.evaluate(() => navigator.userAgent),
        channel: process.env.LESSON_LAYOUT_CHANNEL,
      }
      await writeFile(info.outputPath('book.json'), JSON.stringify(result))
      console.log('BOOK_RESULT', JSON.stringify(result))
      proof.complete = true
      proof.phase = 'complete'
    } finally {
      // Preserve failed baseline phases too; a hung old render loop is a red witness,
      // never a successful read and never permission to relax the candidate's limits.
      await writeFile(info.outputPath('book-phases.json'), JSON.stringify(proof))
      console.log('BOOK_PHASE_RESULT', JSON.stringify(proof))
      await context.close()
    }
  })
