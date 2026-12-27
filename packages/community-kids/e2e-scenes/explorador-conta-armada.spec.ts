import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Conta armada, trocas e problema de compra em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/21')
    const conferir = () => tap(/Conferir/)
    const trocar = botao(/Trocar 10 de unidade/)
    await expect(trocar).toBeVisible()
    await expect(botao(/Pôr:|Tirar:|Abrir 1/)).toHaveCount(0)
    await foto('inicio')
    await conferir()
    await trocar.tap()
    await expect(page.getByLabel('dezena: 6', { exact: true })).toBeVisible()
    await expect(page.getByLabel('unidade: 3', { exact: true })).toBeVisible()
    await foto('trocou')
    await conferir()
    await tap('53')
    await tap('63')
    await tap('Agora outro caso')
    await tap(/Abrir 1 de dezena/)
    await expect(page.getByLabel('unidade: 12', { exact: true })).toBeVisible()
    await expect(botao(/Trocar 10/)).toHaveCount(0)
    await foto('abriu')
    const caixas = await Promise.all(
      ['dezena', 'unidade'].map((c) => botao('Tirar: ' + c).boundingBox()),
    )
    expect(caixas[0]?.y).toBe(caixas[1]?.y)
    for (let i = 0; i < 8; i++) await tap('Tirar: unidade')
    await tap('Tirar: dezena')
    await tap('Tirar: dezena')
    await conferir()
    await tap('Pôr: unidade')
    await conferir()
    await tap('52 + 27 = 79')
    await tap('25 + 27 = 52')
    await tap('Agora crie o seu')
    await foto('historia')
    await tap('A Helena')
    await tap('Trocar: A Helena')
    for (const nome of [
      'A Debinha',
      '45 reais',
      'Vendeu',
      'um livro',
      '18 reais',
      'Com quanto ficou?',
    ])
      await tap(nome)
    await conferir()
    await foto('trocar')
    await tap('Comprou')
    await conferir()
    await tap('63 reais')
    await tap('27 reais')
    await expect(botao('Fazer de novo')).toBeVisible()
    await foto('fim')
    await page.close()
  })
}
