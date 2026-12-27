import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Reflexo, direção da seta e papel furado em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/27')
    const conferir = () => tap(/Conferir/)
    const casa = (i: number, j: number) => 'Linha ' + i + ', coluna ' + j
    const pintar = (i: number, j: number) => tap(casa(i, j))
    await expect(botao(casa(1, 4) + ', já pintada')).toBeDisabled()
    await foto('inicio')
    await pintar(1, 5)
    await foto('encostou')
    await pintar(2, 5)
    await conferir()
    await foto('erro')
    await pintar(2, 5)
    for (const [i, j] of [
      [1, 6],
      [2, 6],
      [3, 6],
      [4, 6],
      [4, 7],
    ] as const)
      await pintar(i, j)
    await conferir()
    await expect(page.getByRole('img', { name: /Seta para a esquerda/ })).toBeVisible()
    await foto('seta')
    await tap('para a esquerda')
    await tap('para a direita')
    await tap('Agora outro caso')
    await foto('papel')
    await pintar(3, 4)
    await conferir()
    await foto('corrigir')
    await pintar(3, 4)
    await pintar(3, 5)
    await conferir()
    await pintar(1, 4)
    await conferir()
    await foto('furos')
    await tap('2')
    await tap('4')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
