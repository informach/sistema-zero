import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Código · balança, pistas e compras em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/14')
    const esq = botao('Cubinho do lado das peças')
    const dir = botao('Cubinho do lado do 16')
    await expect(esq).toHaveCount(6)
    await foto('inicio')
    await esq.first().tap()
    await esq.first().tap()
    await expect(esq).toHaveCount(5)
    await foto('torta')
    await tap(/^Cubinho tirado/)
    for (let i = 0; i < 6; i++) {
      if (w === 390 && i === 0) {
        await tap('Tirar um cubinho da esquerda')
        await tap('Tirar um cubinho da direita')
      } else {
        await esq.first().tap()
        await dir.first().tap()
      }
    }
    await foto('cartas')
    await tap('10')
    await tap('5')
    await tap('Agora outro caso')
    await foto('pistas')
    await tap('Lua')
    await tap('Cartão 5')
    await tap('Cartão 6')
    await foto('lua')
    await expect(botao('Estrela, vale 6')).toHaveCount(3)
    await tap('Cartão 4')
    await tap('Agora um desafio')
    const precos = await Promise.all(
      [3, 6, 9].map((n) => botao('Pôr em ' + n + ' reais').boundingBox()),
    )
    expect(precos.every((b) => b && b.y === precos[0]?.y)).toBeTruthy()
    await expect(botao('caderno').locator('svg')).toHaveCount(1)
    await expect(botao('lápis').locator('svg')).toHaveCount(1)
    const compras = page.locator('[data-ano="separar"] li')
    await expect(compras.nth(0).locator('svg')).toHaveCount(2)
    await expect(compras.nth(1).locator('svg')).toHaveCount(4)
    await foto('compras')
    await tap('lápis')
    await tap('Pôr em 3 reais')
    await tap('caderno')
    await tap('Pôr em 6 reais')
    await foto('precos')
    await tap(/Conferir/)
    await foto('total')
    await tap('12 reais')
    await tap('15 reais')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
