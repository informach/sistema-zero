import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Crescer · quatro figuras, nove saltos e pino em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    const pilha = botao('Peça nova')
    const por = async (col: number, lin: number) => {
      await pilha.first().tap()
      await tap('Casa tracejada, coluna ' + col + ', linha ' + lin)
    }
    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/12')
    await expect(pilha).toHaveCount(5)
    const legenda = await page.getByText('figura 1', { exact: true }).boundingBox()
    const bloco = await page.locator('svg[aria-hidden="true"] rect[rx="5"]').first().boundingBox()
    if (!legenda || !bloco) throw new Error('Figura ou legenda ausente')
    expect(legenda.y).toBeGreaterThan(bloco.y + bloco.height)
    await foto('inicio')
    await pilha.first().tap()
    await tap('Casa vazia, coluna 10, linha 1')
    await expect(pilha).toHaveCount(5)
    await por(8, 1)
    await expect(pilha).toHaveCount(4)
    await foto('montar')
    await por(9, 1)
    await por(9, 2)
    await expect(page.getByRole('group', { name: 'Figura 4: 14 peças' })).toBeVisible()
    await expect(botao('Peça que sobrou')).toHaveCount(2)
    await expect(botao('Peça que sobrou').first()).toBeDisabled()
    await foto('sobra')
    await tap('Agora outro caso')
    await expect(page.getByRole('img', { name: 'Figura 1: 5' })).toBeVisible()
    const salto = 'Mais 3: dar um salto'
    await tap(salto)
    await tap('10')
    await foto('erro')
    await tap('9')
    for (let i = 1; i <= 9; i++) {
      await tap(salto)
      await expect(page.getByRole('status', { name: 'saltos: ' + i })).toBeVisible()
      if (i === 3) await foto('tres')
    }
    await foto('dez')
    await tap('35')
    await tap('30')
    await tap('32')
    await tap('Agora um desafio')
    const reta = page.getByRole('img', { name: /Reta numérica/ })
    await expect(reta).toHaveAccessibleName(/marcando 32$/)
    await foto('pino')
    await tap('Voltar 4')
    await expect(reta).toHaveAccessibleName(/marcando 28$/)
    await tap('Conferir')
    await foto('regra')
    await tap('tirar 2')
    await tap('tirar 4')
    await expect(botao('Fazer de novo')).toBeVisible()
    await foto('fim')
    await page.close()
  })
}
