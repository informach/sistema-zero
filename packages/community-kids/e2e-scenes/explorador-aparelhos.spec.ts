import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('A peça e o programa trabalham juntos e o aparelho muda com a tarefa', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  page.setDefaultTimeout(12000)
  await page.goto('/faca-voce?manifesto=explorador/computacao/7')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  const see = (t: RegExp) => expect(page.getByText(t).first()).toBeVisible()
  const etapa = async (err: string, msg: RegExp, ok: string, ready: RegExp) => {
    await tap(err)
    await see(msg)
    await tap(ok)
    await see(ready)
  }
  await expect(page.getByRole('img', { name: 'Cartaz para pintar' })).toBeVisible()
  await page.screenshot({ path: info.outputPath('cartaz.png') })
  await etapa('Caixa de som', /A caixa toca sons/, 'Tablet', /Toque no programa/)
  await etapa('Gravador', /O gravador guarda sons/, 'Pintura', /O tablet é o aparelho/)
  await expect(page.getByRole('img', { name: 'Cartaz com uma flor pintada' })).toBeVisible()
  await tap('Agora outro caso')
  await etapa('Teclado', /As teclas enviam/, 'Microfone', /Escolha o programa/)
  await page.screenshot({ path: info.outputPath('voz.png') })
  await etapa('Pintura', /O pincel é para/, 'Gravador', /O microfone recebe/)
  await expect(page.getByRole('img', { name: 'Convite de voz gravado' })).toBeVisible()
  await tap('Mais um caso')
  await etapa('Computador de mesa', /Esse computador é grande/, 'Tablet', /No mercado, qual/)
  await etapa('Televisão', /A televisão mostra/, 'Leitor do caixa', /O tablet tem câmera/)
  await see(/Aula concluída/)
  await page.screenshot({ path: info.outputPath('leitor.png') })
})
