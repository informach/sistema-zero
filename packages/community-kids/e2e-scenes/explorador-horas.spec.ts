import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Relógio · ponteiros, digital e duração em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/28')
    const conferir = () => tap(/Conferir/)
    const andar = async (n: number) => {
      for (let i = 0; i < Math.abs(n); i++) await tap(n > 0 ? 'Andar 5 min' : 'Voltar 5 min')
    }
    await expect(botao('Andar 5 min')).toBeVisible()
    await foto('inicio')
    await andar(1)
    await foto('passo')
    await conferir()
    await foto('erro')
    await andar(4)
    await tap('Andar 1 hora')
    await conferir()
    await foto('hora')
    await tap('Voltar 1 hora')
    await conferir()
    await foto('pergunta')
    await tap('5')
    await tap('25')
    await tap('Agora outro caso')
    await expect(page.getByLabel('Relógio digital: 10:00')).toBeVisible()
    await foto('digital')
    await andar(8)
    await conferir()
    await andar(1)
    await expect(page.getByLabel('Relógio digital: 10:45')).toBeVisible()
    await conferir()
    await foto('faltam')
    await tap('45')
    await tap('15')
    await tap('Agora um desafio')
    await foto('filme')
    await andar(-2)
    await conferir()
    await andar(-8)
    await conferir()
    await foto('segundos')
    await tap('45 segundos')
    await tap('15 segundos')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
