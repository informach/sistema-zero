import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Lados e cópia na malha em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/26')
    const conferir = () => tap(/Conferir/)
    const juntar = async (nome: string, grupo: number) => {
      await tap(nome)
      await tap('Pôr em ' + grupo + ' lados')
    }
    const quadrado = 'figura de 4 lados iguais, girada'
    await expect(botao(quadrado)).toBeVisible()
    await foto('inicio')
    const tres = botao('Pôr em 3 lados')
    expect((await tres.boundingBox())?.y).toEqual((await botao('Pôr em 4 lados').boundingBox())?.y)
    await juntar('figura de 3 lados, girada', 3)
    await juntar('figura de 3 lados', 3)
    await juntar(quadrado, 3)
    await juntar('figura inclinada de 4 lados', 4)
    await juntar('figura de 4 lados, um par de lados na mesma direção', 4)
    await conferir()
    await foto('erro')
    await juntar(quadrado, 4)
    await conferir()
    await foto('paralelos')
    await tap('retângulo')
    await tap('trapézio')
    await tap('Agora outro caso')
    const casa = (i: number, j: number) => 'Linha ' + i + ', coluna ' + j
    await expect(botao(casa(1, 2) + ', já pintada')).toBeDisabled()
    await foto('inicioMalha')
    await tap(casa(1, 6))
    await tap(casa(2, 5))
    await conferir()
    await foto('erroMalha')
    await tap(casa(2, 5))
    await tap(casa(2, 6))
    await tap(casa(3, 6))
    await conferir()
    await tap(casa(3, 7))
    await conferir()
    await foto('resultado')
    await tap('paralelas')
    await tap('congruentes')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
