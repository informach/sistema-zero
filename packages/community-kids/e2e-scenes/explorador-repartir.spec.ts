import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Divisão, metade, dobro, resto e história em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/23')
    const conferir = () => tap(/Conferir/)
    const toca = (i: number) => tap(new RegExp('Pôr uma na parte ' + i + ' '))
    const todos = 'Dar uma para cada parte'
    const vezes = async (n: number, nome: string) => {
      for (let i = 0; i < n; i++) await tap(nome)
    }
    await expect(botao(todos)).toBeVisible()
    const caixas = await Promise.all(
      [1, 2, 3].map((n) => botao('Pôr uma na parte ' + n + ' (tem 0)').boundingBox()),
    )
    for (const caixa of caixas) expect(caixa?.y).toEqual(caixas[0]?.y)
    await foto('inicio')
    for (const i of [1, 2, 3, 1, 1, 2]) await toca(i)
    await foto('primeira')
    await vezes(2, todos)
    await expect(botao(todos)).toBeDisabled()
    await conferir()
    await foto('erro')
    await tap('Tirar uma da parte 1')
    await toca(3)
    await foto('corrigiu')
    await conferir()
    await tap('3')
    await tap('4')
    await tap('Agora outro caso')
    await vezes(7, todos)
    await foto('estrelas')
    await conferir()
    await tap('7')
    await tap('28')
    await tap('Agora um desafio')
    await vezes(3, 'Pôr: grupos')
    await vezes(3, 'Pôr: em cada grupo')
    await foto('triplo')
    await conferir()
    await foto('resto')
    await tap('4')
    await tap('2')
    await tap('Agora crie o seu')
    await foto('historia')
    for (const nome of ['A Debinha', '4', 'figurinhas', '4 amigos', 'Quantas cada um ganhou?'])
      await tap(nome)
    await conferir()
    await tap('20')
    await conferir()
    await tap('16')
    await tap('5')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
