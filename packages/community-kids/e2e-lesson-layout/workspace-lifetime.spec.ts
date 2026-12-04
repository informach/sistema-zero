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
