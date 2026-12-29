import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Guardar · usadas ou cheias em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/15')
    const soltas = botao('Peça solta')
    const encher = (k: number) => tap('Caixa ' + k + ', vazia')
    await expect(soltas).toHaveCount(31)
    await foto('inicio')
    await encher(1)
    await expect(soltas).toHaveCount(26)
    await soltas.first().tap()
    await encher(3)
    await expect(soltas).toHaveCount(25)
    await tap('Caixa 2, com 1')
    for (let i = 3; i <= 6; i++) await encher(i)
    await expect(soltas).toHaveCount(1)
    await foto('sobra')
    await encher(8)
    await expect(page.getByText('Quantas caixas você usou?', { exact: true }).first()).toBeVisible()
    await foto('usadas')
    await tap('6')
    await tap('7')
    await tap('Agora outro caso')
    await expect(soltas).toHaveCount(17)
    for (let i = 1; i <= 6; i++) await encher(i)
    await expect(botao('Caixa 6, com 2')).toBeVisible()
    await expect(
      page.getByText('Quantas caixas ficaram cheias?', { exact: true }).first(),
    ).toBeVisible()
    await foto('cheias')
    await tap('6')
    await tap('5')
    await expect(botao('Fazer de novo')).toBeVisible()
    await foto('fim')
    await page.close()
  })
}
