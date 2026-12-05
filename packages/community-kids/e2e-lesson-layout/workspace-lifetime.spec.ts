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

for (const delay of [0, 500, 2000])
  test(`Jardim 3D preserva animação, mensagem e renomeação ao sair pelo menu: ${delay}ms`, async ({
    page,
  }) => {
    test.setTimeout(90000)
    page.on('console', (message) => {
      if (message.text().startsWith('JARDIM_')) console.log(message.text())
    })
    await page.goto('/?workspace-lifetime=exit')
    await expect
      .poll(() => page.evaluate(() => window.jardimExit?.read().animations ?? 0), {
        timeout: 30000,
      })
      .toBe(1)
    await expect(page.locator('[data-sz-blocks-loading]')).toHaveCount(0)
    const edited = await page.evaluate(() => window.jardimExit!.edit())
    expect(edited).toEqual({ renamed: true, message: true, animations: 2 })
    if (delay) await page.waitForTimeout(delay)
    await page.getByRole('button', { name: 'Sair da aula', exact: true }).click()
    await expect(page.locator('.blocklyWorkspace')).toHaveCount(0)
    console.log(
      'JARDIM_EXIT_BEFORE_OPEN',
      JSON.stringify(
        await page.evaluate(async () => ({
          saves: window.jardimExit!.saving(),
          disk: await window.jardimExit!.disk(),
        })),
      ),
    )
    await page.getByRole('button', { name: 'Voltar à aula', exact: true }).click()
    const editor = page.locator('[data-jardim-exit-editor]')
    await expect(editor.getByText('memoriaRenomeada', { exact: true })).toBeVisible({
      timeout: 30000,
    })
    await expect(editor.getByText('Ultima mensagem preservada', { exact: true })).toBeVisible()
    await expect(
      editor.locator(
        'svg.blocklySvg > g.blocklyWorkspace > g.blocklyBlockCanvas .sz_g3d_play_animation',
      ),
    ).toHaveCount(2)
    await page.reload()
    await expect(editor.getByText('memoriaRenomeada', { exact: true })).toBeVisible({
      timeout: 30000,
    })
    await expect(editor.getByText('Ultima mensagem preservada', { exact: true })).toBeVisible()
    await expect(
      editor.locator(
        'svg.blocklySvg > g.blocklyWorkspace > g.blocklyBlockCanvas .sz_g3d_play_animation',
      ),
    ).toHaveCount(2)
  })

test('Livro 3D mede primeira textura e janela inicial', async ({ page }, info) => {
  test.setTimeout(90000)
  const textures: Array<{ num: number; width: number; elapsedMs: number }> = []
  page.on('console', (m) => {
    const t = m.text()
    if (t.startsWith('BOOK_TEXTURE:')) textures.push(JSON.parse(t.slice(13)))
  })
  const started = Date.now()
  await page.goto('/?workspace-lifetime=book')
  await expect.poll(() => textures.some((t) => t.num === 1), { timeout: 60000 }).toBe(true)
  const firstTextureMs = Date.now() - started
  await expect.poll(() => textures.length, { timeout: 30000 }).toBeGreaterThanOrEqual(4)
  await page.screenshot({ path: info.outputPath('book.png') })
  const result = { firstTextureMs, textures }
  await writeFile(info.outputPath('book-timings.json'), JSON.stringify(result))
  console.log('BOOK_RESULT', JSON.stringify(result))
})
