import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Ação e resposta aparecem na ordem certa, inclusive o botão de ouvir o sino', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  page.setDefaultTimeout(12000)
  await page.goto('/faca-voce?manifesto=explorador/computacao/8')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  const see = (t: RegExp) => expect(page.getByText(t).first()).toBeVisible()
  const etapa = async (err: string, msg: RegExp, ok: string, ready: RegExp) => {
    await tap(err)
    await see(msg)
    await tap(ok)
    await see(ready)
  }

  await page.screenshot({ path: info.outputPath('letra.png') })
  await etapa('Câmera', /A câmera manda imagens/, 'Tecla A', /A letra entrou/)
  await etapa('Caixa de som', /Na caixa de som/, 'Tela', /A tecla enviou/)
  await expect(page.getByRole('img', { name: 'Letra A na tela' })).toBeVisible()
  await tap('Agora outro caso')
  await expect(page.getByRole('button', { name: 'Tocar sino' })).toHaveCount(0)
  await etapa('Tela de saída', /A tela de saída/, 'Botão', /Por onde deve sair/)
  await etapa('Tela', /Som é para/, 'Caixa de som', /O botão recebe o toque/)
  await expect(page.getByRole('img', { name: 'Campainha ligada' })).toBeVisible()
  await page.evaluate(() => {
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (t) {
      document.body.dataset.sinos = String(Number(document.body.dataset.sinos || 0) + 1)
      start.call(this, t)
    }
  })
  await tap('Tocar sino')
  await expect(page.locator('body')).toHaveAttribute('data-sinos', '2')
  await page.screenshot({ path: info.outputPath('sino.png') })
  await tap('Mais um caso')
  await etapa('Caixa de som', /A caixa de som traz/, 'Mouse', /O desenho ficou pronto/)
  await etapa('Teclado', /O teclado manda/, 'Impressora', /O mouse é entrada/)
  await expect(page.getByRole('img', { name: 'Flor impressa' })).toBeVisible()
  await see(/Aula concluída/)
  await page.screenshot({ path: info.outputPath('impressora.png') })
})
