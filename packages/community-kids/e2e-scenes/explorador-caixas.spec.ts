import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Caixas · redistribuição, limite e menor total em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    const caixa = (n: number, qtd: number) => 'Caixa ' + n + ', com ' + qtd
    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/13')
    await expect(botao(caixa(1, 0))).toBeVisible()
    await foto('inicio')
    await botao('Peça').first().tap()
    await tap(caixa(1, 0))
    await tap(caixa(1, 1))
    await foto('erro')
    await tap(caixa(2, 0))
    await expect(botao(caixa(1, 1))).toBeVisible()
    for (let i = 3; i <= 5; i++) await tap(caixa(i, 0))
    await foto('sobra')
    await tap(caixa(5, 1))
    await tap('Agora outro caso')
    await foto('segunda')
    for (let j = 0; j < 2; j++) for (let i = 1; i <= 4; i++) await tap(caixa(i, j))
    await foto('oito')
    await tap(caixa(2, 2))
    await expect(botao(caixa(2, 3))).toBeVisible()
    await foto('pergunta')
    await tap('8')
    await tap('12')
    await tap('9')
    await expect(botao('Fazer de novo')).toBeVisible()
    await foto('fim')
    await page.close()
  })
}
