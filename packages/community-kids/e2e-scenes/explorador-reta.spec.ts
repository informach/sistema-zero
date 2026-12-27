import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Reta · saltos, bandeira, compensação em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/20')
    const saltar = async (s: number, n = 1) => {
      for (let i = 0; i < n; i++) await tap((s > 0 ? 'Andar ' : 'Voltar ') + Math.abs(s))
    }
    const conferir = () => tap(/Conferir/)
    const posicao = (n: number) =>
      expect(page.getByRole('img', { name: new RegExp('marcando ' + n + '$') })).toBeVisible()
    await expect(botao('Voltar 100')).toBeDisabled()
    await foto('inicio')
    await saltar(100, 4)
    await conferir()
    await foto('passou')
    await saltar(-100)
    await saltar(10, 4)
    await posicao(340)
    await foto('pino')
    await conferir()
    await tap('400')
    await tap('300')
    await tap('Agora outro caso')
    await saltar(100, 7)
    await foto('bandeira')
    await saltar(-10, 2)
    await posicao(680)
    await expect(page.getByText('Cheguei!', { exact: true })).toBeVisible()
    await foto('chegou')
    await conferir()
    await tap('608')
    await tap('680')
    await tap('Agora um desafio')
    await posicao(45)
    await saltar(20)
    await expect(botao('Andar 20')).toBeDisabled()
    await posicao(65)
    await saltar(-1)
    await posicao(64)
    await foto('soma')
    await conferir()
    await tap('64')
    await tap('74')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
