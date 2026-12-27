import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Pares de objetos, sólidos e planificações em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/25')
    const conferir = () => tap(/Conferir/)
    const par = async (obj: string, alvo: string) => {
      await tap(obj)
      await expect(botao(obj)).toHaveAttribute('aria-pressed', 'true')
      await tap('Pôr em ' + alvo)
    }
    await expect(botao('lata')).toBeVisible()
    await foto('inicio')
    await tap('chapéu de festa')
    const cone = page.locator('[data-fg-drop="3"]')
    await cone.scrollIntoViewIfNeeded()
    const caixa = await cone.boundingBox()
    if (!caixa) throw new Error('O cone deve estar visível')
    await page.touchscreen.tap(caixa.x + caixa.width / 2, caixa.y + caixa.height - 25)
    await expect(cone.getByRole('button', { name: 'chapéu de festa' })).toBeVisible()
    await foto('chapeu')
    await par('dado', 'cilindro')
    await par('lata', 'cubo')
    await par('bola', 'esfera')
    await conferir()
    await foto('erro')
    await par('lata', 'cilindro')
    await par('dado', 'cubo')
    await foto('pares')
    await conferir()
    await foto('pergunta')
    await tap('esfera')
    await tap('cubo')
    await tap('Agora outro caso')
    await foto('papeis')
    await par('caixa aberta com 1 quadrado e 4 triângulos', 'pirâmide')
    await par('caixa aberta com 2 círculos e 1 retângulo', 'cilindro')
    await par('caixa aberta com 6 quadrados', 'cubo')
    await conferir()
    await foto('seis')
    await tap('8')
    await tap('6')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
