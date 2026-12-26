import { expect, test } from '@playwright/test'

for (const [largura, altura] of [
  [390, 844],
  [1280, 800],
] as const) {
  test(
    'Gráfico · somar uma vez e atualizar só a banana em ' + largura,
    async ({ browser }, info) => {
      const page = await browser.newPage({
        viewport: { width: largura, height: altura },
        hasTouch: true,
      })
      await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/8')
      const btn = (name: string) => page.getByRole('button', { name, exact: true })
      const tap = (name: string) => btn(name).tap({ timeout: 4000 })
      const foto = async (n: string) =>
        page.screenshot({ path: info.outputPath(n + largura + '.png'), animations: 'disabled' })
      await expect(btn('Barra da maçã')).toBeVisible()
      await foto('inicio')
      await tap('Barra da maçã')
      await tap('Barra da maçã')
      await expect(btn('11')).toHaveCount(0)
      await tap('Barra da banana')
      await tap('Barra da uva')
      await foto('soma')
      await tap('8')
      await tap('11')
      await tap('Agora outro caso')
      await foto('chegam')
      await tap('Barra da uva')
      await tap('Barra da banana')
      await foto('escolhida')
      await tap('Mais uma maçã')
      await expect(page.getByText('total antes', { exact: true })).toBeVisible()
      await tap('Mais uma banana')
      await expect(btn('13')).toHaveCount(0)
      await foto('falta')
      await tap('Mais uma banana')
      await foto('total')
      await tap('11')
      await tap('13')
      await expect(btn('Fazer de novo')).toBeVisible()
      await expect(page.getByText('5 + 5 + 3 =', { exact: true })).toBeVisible()
      await foto('fim')
      await page.close()
    },
  )
}
