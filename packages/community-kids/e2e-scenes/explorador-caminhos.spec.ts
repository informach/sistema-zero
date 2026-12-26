import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Caminhos · galeria, repetição e bebedouro em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()
    const ponto = (x: number, y: number) =>
      new RegExp(x + y === 4 ? '^Estrela' : '^Ponto ' + x + ' à direita e ' + y + ' acima')
    const caminho = async (passos: string) => {
      let x = 0,
        y = 0
      for (const passo of passos) {
        if (passo === 'U') y++
        else x++
        await tap(ponto(x, y))
      }
    }
    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/10')
    await expect(botao(ponto(1, 0))).toBeVisible()
    await foto('mapa')
    await tap(ponto(2, 0))
    await tap(ponto(1, 0))
    await foto('passo')
    await tap('Desfazer')
    await caminho('RUUR')
    await foto('pergunta')
    await tap('5')
    await tap('4')
    await caminho('RUUR')
    await expect(page.getByText(/Esse caminho já/).first()).toBeVisible()
    await caminho('URUR')
    await tap('Agora outro caso')
    for (const rota of ['RRUU', 'RURU', 'RUUR', 'URRU', 'URUR', 'UURR']) {
      await caminho(rota)
    }
    await expect(page.getByRole('img', { name: /guardado/ })).toHaveCount(6)
    await foto('seis')
    await tap('Agora crie o seu')
    const casa = (i: number) =>
      new RegExp('^Linha ' + (1 + Math.floor(i / 7)) + ', coluna ' + (1 + (i % 7)))
    await expect(botao(casa(28))).toBeVisible()
    await foto('escola')
    await tap(casa(29))
    await tap(casa(22))
    await expect(botao(casa(15))).toBeDisabled()
    await tap(casa(29))
    for (const i of [30, 23, 16, 17, 18, 11, 4, 5, 6]) await tap(casa(i))
    await foto('chegada')
    await tap('Conferir')
    await tap('À esquerda e para baixo')
    await tap('À direita e para cima')
    await expect(botao('Fazer de novo')).toBeVisible()
    await foto('fim')
    await page.close()
  })
}
