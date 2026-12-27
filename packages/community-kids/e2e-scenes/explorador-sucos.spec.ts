import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Votos · marca, colunas, diferença e dupla entrada em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/31')
    const conferir = () => tap(/Conferir/)
    const maca = botao('maçã').first()
    const contar = async (f: string, n: number) => {
      for (let i = 0; i < Math.abs(n); i++)
        await tap((n < 0 ? 'Tirar da coluna ' : 'Pôr na coluna ') + f)
    }
    await expect(maca).toBeVisible()
    await foto('inicio')
    await maca.tap()
    await expect(botao('maçã, já contada')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('group', { name: 'Gráfico' }).getByText('0')).toHaveCount(3)
    await contar('maçã', 1)
    await foto('uma')
    await tap('maçã, já contada')
    await contar('maçã', 7)
    await contar('banana', 3)
    await contar('uva', 2)
    await expect(botao('Pôr na coluna uva')).toBeDisabled()
    await conferir()
    await foto('erro')
    await contar('maçã', -1)
    await contar('banana', 1)
    await conferir()
    await foto('diferenca')
    await tap('7')
    await tap('5')
    await tap('Agora outro caso')
    await foto('tabela')
    await tap('a pé, tarde: 4')
    await conferir()
    await tap('a pé, manhã: 7')
    await conferir()
    await foto('soma')
    await tap('14')
    await tap('11')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
