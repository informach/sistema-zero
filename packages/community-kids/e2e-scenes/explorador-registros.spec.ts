import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Registrar quantidades e sons, completar um pixel e montar a data sem trocar dia e mês', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  page.setDefaultTimeout(12000)
  await page.goto('/faca-voce?manifesto=explorador/computacao/9')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  const see = (t: RegExp) => expect(page.getByText(t).first()).toBeVisible()
  const etapa = async (err: string, msg: RegExp, ok: string, ready: RegExp) => {
    await tap(err)
    await see(msg)
    await tap(ok)
    await see(ready)
  }

  await expect(page.getByRole('img', { name: 'Ramo com três folhas' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('ramo.png') })
  await etapa('Desenho', /O desenho mostra/, 'Número 3', /Três o quê/)
  await etapa('Dias', /Dias medem tempo/, 'Folhas', /Três folhas!/)
  await tap('Agora outro caso')
  await expect(page.getByRole('img', { name: 'Sabiá cantando' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('sabia.png') })
  await etapa('Foto', /A foto mostra/, 'Gravação', /Dê um nome/)
  await etapa('Chuva', /A gravação veio/, 'Sabiá', /Uma gravação guarda/)
  await tap('Ouvir canto de brincadeira')
  await tap('Mais um caso')
  await expect(page.locator('.ix-pixels [data-vazio=true]')).toHaveCount(1)
  await page.screenshot({ path: info.outputPath('cor.png') })
  await etapa('Azul', /Com um pixel/, 'Vermelho', /A feira é no dia/)
  await expect(page.locator('.ix-pixels [data-vazio=true]')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('dia.png') })
  await etapa('08/05', /Nessa ordem/, '05/08', /O desenho guarda/)
  await expect(page.locator('.ix-data b')).toHaveText(['05', '08', '2027'])
  await see(/Aula concluída/)
  const boxes = await page
    .locator('.ix-data b')
    .evaluateAll((nodes) => nodes.map((v) => v.getBoundingClientRect()))
  expect(boxes[1]!.left - boxes[0]!.right).toBeGreaterThanOrEqual(4)
  expect(boxes[2]!.left - boxes[1]!.right).toBeGreaterThanOrEqual(4)
  await page.screenshot({ path: info.outputPath('fim.png') })
})
