import { expect, test } from '@playwright/test'

for (const [largura, altura] of [
  [390, 844],
  [1280, 800],
] as const) {
  test(
    'Balança · tirar, equilibrar e escrever três somas em ' + largura,
    async ({ browser }, info) => {
      test.setTimeout(120000)
      const page = await browser.newPage({
        viewport: { width: largura, height: altura },
        hasTouch: true,
      })
      page.setDefaultTimeout(6500)
      await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/9')
      const btn = (name: string) => page.getByRole('button', { name, exact: true })
      const tap = (name: string) => btn(name).tap()
      const foto = async (n: string) =>
        page.screenshot({ path: info.outputPath(n + largura + '.png'), animations: 'disabled' })
      const peca = (nome: string) => page.getByRole('button', { name: new RegExp('^' + nome) })
      const tirar = async (nome: string) => peca(nome).first().tap()
      const roxa = 'Peça roxa'
      const dir = 'Peça amarela, prato da direita'
      const esq = 'Peça amarela, prato da esquerda'
      await expect(peca(roxa)).toHaveCount(2)
      await foto('inicio')
      await tirar(roxa)
      await expect(page.getByText('inclinada', { exact: true })).toBeVisible()
      await tirar(roxa)
      await expect(peca(roxa)).toHaveCount(1)
      await foto('desceu')
      for (let i = 0; i < 3; i++) await tirar(dir)
      await foto('reto')
      await tap('6')
      await tap('3')
      await tap('Agora outro caso')
      await tirar('Caixa')
      await expect(peca('Caixa')).toHaveCount(2)
      await foto('caixas')
      for (let i = 0; i < 4; i++) {
        await tirar(esq)
        await tirar(dir)
      }
      await expect(peca(dir)).toHaveCount(8)
      await tap('8')
      await tap('4')
      await foto('pares')
      await tap('Agora crie o seu')
      const conta = page.getByRole('group', { name: 'Conta 1', exact: true })
      const parcelas = await conta
        .locator('output')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top))
      expect(parcelas).toHaveLength(2)
      expect(Math.abs(parcelas[0]! - parcelas[1]!)).toBeLessThan(2)
      await foto('contas')
      for (const i of [1, 2, 3]) {
        for (const [nome, n] of [
          ['primeiro', i],
          ['segundo', 12 - i],
        ] as const)
          for (let j = 0; j < n; j++) await tap('Pôr: ' + nome + ' número da conta ' + i)
      }
      await tap('Tirar: segundo número da conta 3')
      await tap('Conferir')
      await foto('erro')
      await tap('Pôr: segundo número da conta 3')
      await tap('Conferir')
      await tap('Os números são os mesmos')
      await tap('Os dois lados valem 12')
      await expect(btn('Fazer de novo')).toBeVisible()
      await foto('fim')
      await page.close()
    },
  )
}
