import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Casas decimais, comparação e zero em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/19')
    const por = async (casa: string, n: number) => {
      for (let i = 0; i < n; i++) await tap('Pôr: ' + casa)
    }
    const conferir = () => tap(/Conferir/)
    await expect(botao('Pôr: centena')).toBeVisible()
    await foto('inicio')
    await por('centena', 2)
    await por('dezena', 4)
    await por('unidade', 4)
    await conferir()
    await foto('errado')
    await tap('Tirar: unidade')
    await foto('certo')
    await conferir()
    await tap('4')
    await foto('cartas')
    await tap('40')
    await tap('Agora outro caso')
    await tap('532')
    await tap('532, lugar 1')
    await tap('325')
    await foto('ordem')
    for (const s of ['352', '523', '532']) await tap(s)
    await conferir()
    await tap('3910')
    await tap('400')
    await tap('Agora um desafio')
    const casas = ['milhar', 'centena', 'dezena', 'unidade']
    const posicoes = await Promise.all(
      casas.map(async (casa) => {
        const caixa = await botao('Pôr: ' + casa).boundingBox()
        if (!caixa) throw Error('Falta controle da casa ' + casa)
        return caixa
      }),
    )
    for (const [i, caixa] of posicoes.entries()) {
      expect(caixa.x).toBeGreaterThanOrEqual(
        i === 0 ? 0 : posicoes[i - 1]!.x + posicoes[i - 1]!.width,
      )
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(w)
      expect(caixa.y).toBeCloseTo(posicoes[0]!.y, 0)
    }
    await por('milhar', 1)
    await por('centena', 3)
    await por('unidade', 5)
    await expect(page.getByLabel('dezena: 0', { exact: true })).toBeVisible()
    await expect(botao('Tirar: dezena')).toBeDisabled()
    await foto('milhar')
    await conferir()
    await tap('240')
    await tap('2040')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
