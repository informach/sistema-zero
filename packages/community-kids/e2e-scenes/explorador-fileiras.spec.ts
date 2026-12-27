import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Grupos iguais, ordem e história em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/22')
    const ajustar = async (nome: string, n: number) => {
      for (let i = 0; i < Math.abs(n); i++) await tap((n > 0 ? 'Pôr: ' : 'Tirar: ') + nome)
    }
    const conferir = () => tap(/Conferir/)
    const grupos = (n: number) => ajustar('grupos', n)
    const cada = (n: number) => ajustar('em cada grupo', n)
    await expect(page.getByText('Toque no + de grupos para começar.')).toBeVisible()
    await foto('inicio')
    await grupos(4)
    await foto('quatro')
    await cada(9)
    await foto('dez')
    const limites = await page
      .locator('[data-ano="grupos"] svg')
      .evaluateAll((ns) => ns.map((n) => n.getBoundingClientRect().right))
    expect(limites.length).toBeGreaterThanOrEqual(40)
    expect(Math.max(...limites)).toBeLessThanOrEqual(w)
    await conferir()
    await cada(-5)
    await foto('lapis')
    await conferir()
    await tap('9')
    await tap('20')
    await tap('Agora outro caso')
    await grupos(3)
    await cada(3)
    await conferir()
    await foto('virada')
    await grupos(1)
    await cada(-1)
    await foto('estrelas')
    await conferir()
    await tap('7')
    await tap('12')
    await tap('Agora crie o seu')
    await foto('historia')
    for (const name of ['O Dedé', '2 potes', '3', 'conchas', 'Quantas são ao todo?'])
      await tap(name)
    await conferir()
    await tap('6 potes')
    await conferir()
    await tap('9')
    await tap('18')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
