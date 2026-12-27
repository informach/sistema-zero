import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test(
    'Chance · empate, mais chance, verde possível e impossível em ' + w,
    async ({ browser }, info) => {
      test.setTimeout(110000)
      const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
      page.setDefaultTimeout(6500)
      const foto = async (nome: string) =>
        page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
      const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
      const tap = (name: RegExp | string) => botao(name).tap()

      await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/30')
      const conferir = () => tap(/Conferir/)
      const bolas = async (n: number, cor: string) => {
        for (let j = 0; j < Math.abs(n); j++)
          await tap((n < 0 ? 'Tirar' : 'Pôr') + ': bolas ' + cor)
      }
      await expect(botao('Pôr: bolas azuis')).toBeVisible()
      await foto('vazio')
      await bolas(1, 'azuis')
      await bolas(1, 'vermelhas')
      await foto('duas')
      await conferir()
      await bolas(2, 'azuis')
      await bolas(2, 'vermelhas')
      await conferir()
      await foto('empate')
      await expect(botao('Pôr: bolas azuis')).toBeDisabled()
      await bolas(-1, 'vermelhas')
      await bolas(1, 'azuis')
      await conferir()
      await foto('pergunta')
      await tap('impossível')
      await tap('pouco provável')
      await tap('Agora outro caso')
      await foto('segundo')
      await bolas(2, 'azuis')
      await bolas(2, 'amarelas')
      await bolas(1, 'verdes')
      await foto('verde')
      await conferir()
      await foto('erro')
      await bolas(-1, 'verdes')
      await bolas(1, 'amarelas')
      await conferir()
      await foto('final')
      await tap('talvez')
      await tap('é certo')
      await expect(botao('Fazer de novo')).toBeVisible()
      await page.close()
    },
  )
}
