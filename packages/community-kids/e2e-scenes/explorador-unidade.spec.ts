import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Quilos e gramas · limite e pesos adicionados em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/16')
    const por = (k: number) => tap('Peso de ' + k + ' gramas: toque para pôr na caixa')
    const ponteiro = async (v: number) =>
      await expect(page.getByLabel('O ponteiro marca ' + v + ' gramas')).toBeVisible()
    await ponteiro(5650)
    await foto('inicio')
    await tap('600')
    await tap('6000')
    await foto('pesos')
    const caixa = page.locator('[data-fg-drop="caixa"]').first()
    const parte = await caixa.boundingBox()
    const aviso = await page.getByText('Complete até a linha', { exact: true }).boundingBox()
    expect(
      parte &&
        aviso &&
        (w === 390 ? aviso.y > parte.y + parte.height : aviso.x > parte.x + parte.width),
    ).toBeTruthy()
    if (w === 1280) {
      await botao(/Peso de 50 gramas: toque/).dragTo(page.locator('[data-fg-drop="caixa"]').last())
      await ponteiro(5700)
      await tap(/Peso de 50 gramas na caixa/)
      await ponteiro(5650)
    }
    await por(100)
    await ponteiro(5750)
    await tap(/Peso de 100 gramas na caixa/)
    await ponteiro(5650)
    for (let i = 0; i < 4; i++) await por(100)
    await ponteiro(6050)
    await foto('excesso')
    await ponteiro(5950)
    await por(50)
    await ponteiro(6000)
    await foto('quanto')
    await tap('650')
    await tap('350')
    await tap('Agora outro caso')
    await tap('2000')
    for (let i = 0; i < 6; i++) await por(50)
    await ponteiro(2000)
    await foto('segundo')
    await tap('300')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
