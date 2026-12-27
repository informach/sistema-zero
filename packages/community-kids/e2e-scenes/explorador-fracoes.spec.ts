import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Barra e coleção · pintar, apagar e comparar em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/24')
    const conferir = () => tap(/Conferir/)
    const parte = (i: number) => botao('Parte ' + i)
    await expect(parte(1)).toBeVisible()
    await foto('inicio')
    await parte(3).tap()
    await expect(parte(3)).toHaveAttribute('aria-pressed', 'true')
    await foto('marca')
    await parte(2).tap()
    await conferir()
    await foto('erro')
    await parte(3).tap()
    await expect(parte(3)).toHaveAttribute('aria-pressed', 'false')
    await conferir()
    await foto('comparar')
    await tap('a quarta parte')
    await tap('a metade')
    await tap('Agora outro caso')
    await foto('malha')
    const p1 = await parte(2).boundingBox()
    const p2 = await parte(7).boundingBox()
    expect(p1?.x).toEqual(p2?.x)
    await parte(2).tap()
    await conferir()
    await parte(7).tap()
    await foto('grupo')
    await conferir()
    await foto('decima')
    await tap('10')
    await tap('1')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
