import { expect, test } from '@playwright/test'
import { projectBlocksKey, projectFilesKey } from '../src/state/projectStorageKeys'
import { pasteBlocklyBlocks } from './helpers/blockly'
import { readProjectStorageRecord } from './projectStorageInspection'

test('a Ponte conserva o trabalho guiado ao tentar digitar e reabrir o projeto', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: '+ Novo projeto' }).first().click()
  await page.getByRole('button', { name: 'Criar e abrir' }).click()
  await expect(page).toHaveURL(/\/editor\//)
  await pasteBlocklyBlocks(page, {
    type: 'sz_frame_start',
    inputs: {
      CHILDREN: {
        block: {
          type: 'sz_js_console_log_text',
          fields: { VALUE: 'Trabalho guiado preservado' },
          editable: false,
          movable: false,
          deletable: false,
          data: JSON.stringify({ szAssembler: ['VALUE'], periodicKey: 'preservar' }),
        },
      },
    },
  })
  const id = decodeURIComponent(new URL(page.url()).pathname.split('/').at(-1)!)
  const stored = async () =>
    JSON.stringify(await readProjectStorageRecord(page, projectBlocksKey(id)))
  await expect.poll(stored).toContain('Trabalho guiado preservado')
  await page.getByRole('button', { name: 'Ponte', exact: true }).click()
  const notice = page.getByRole('note').filter({ hasText: 'preservar os cadeados e as lacunas' })
  await expect(notice).toBeVisible()
  await page.getByRole('button', { name: 'script.js' }).first().click()
  const editor = page.locator('.monaco-editor').first()
  await expect(editor).toBeVisible()
  await expect(editor.locator('.view-lines')).toContainText('Trabalho guiado preservado')
  await editor.locator('.view-line').first().click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText('console.log("Não pode substituir");')
  await expect(editor.locator('.view-lines')).toContainText('Trabalho guiado preservado')
  await page.reload()
  await expect(notice).toBeVisible()
  await expect.poll(stored).toContain('Trabalho guiado preservado')
  const saved = await stored()
  expect(saved).toContain('szAssembler')
  expect(saved).toContain('preservar')
  expect(saved).toContain('"editable":false')
  expect(saved).toContain('"movable":false')
  expect(saved).toContain('"deletable":false')
})

test('um projeto comum continua editável pela Ponte e conserva a edição ao reabrir', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: '+ Novo projeto' }).first().click()
  await page.getByRole('button', { name: 'Criar e abrir' }).click()
  await expect(page).toHaveURL(/\/editor\//)
  await page.getByRole('button', { name: 'Ponte', exact: true }).click()
  await expect(
    page.getByRole('note').filter({ hasText: 'preservar os cadeados e as lacunas' }),
  ).toHaveCount(0)
  await page.getByRole('button', { name: 'script.js' }).first().click()
  const editor = page.locator('.monaco-editor').first()
  await expect(editor).toBeVisible()
  await editor.locator('.view-line').first().click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.insertText('console.log("Projeto comum editável");')
  const id = decodeURIComponent(new URL(page.url()).pathname.split('/').at(-1)!)
  await expect
    .poll(async () => JSON.stringify(await readProjectStorageRecord(page, projectFilesKey(id))))
    .toContain('Projeto comum editável')
  await page.reload()
  await page.getByRole('button', { name: 'script.js' }).first().click()
  await expect(page.locator('.monaco-editor .view-lines').first()).toContainText(
    'Projeto comum editável',
  )
})
