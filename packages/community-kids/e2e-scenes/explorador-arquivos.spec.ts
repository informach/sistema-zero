import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
for (const sol of [true, false]) {
  test(
    'Salvar, abrir a cópia e testar os formatos do convite com ' + (sol ? 'Sol' : 'Estrela'),
    async ({ page }, info) => {
      test.setTimeout(120000)
      page.setDefaultTimeout(12000)
      await page.goto('/faca-voce?manifesto=explorador/computacao/10')
      const btn = (name: string) => page.getByRole('button', { name, exact: true })
      const tap = (name: string) => btn(name).tap()
      const see = (t: RegExp) => expect(page.getByText(t).first()).toBeVisible()
      const shot = async (name: string) => {
        if (sol) await page.screenshot({ path: info.outputPath(name + '.png') })
      }
      await tap('Mudar cor')
      await tap('Mudar legenda')
      await see(/Vem brincar/)
      await shot('capas')
      const nome = sol ? 'Sol' : 'Estrela'
      await tap(nome)
      await see(/Abra a capa/)
      await shot('salvo')
      await tap(sol ? 'Estrela' : 'Sol')
      await see(/Essa é outra capa/)
      await tap(nome)
      await see(/Você usou o nome/)
      await tap('Agora outro caso')
      await tap(sol ? 'Flor' : 'Coração')
      await see(/Agora abra/)
      await shot('copias')
      await tap('Original')
      await see(/Essa é a versão antiga/)
      await tap('Nova')
      await see(/Você abriu a cópia/)
      await tap('Mais um caso')
      await tap('Mudar figura')
      await tap('Mudar frase')
      await expect(btn('Testar')).toBeDisabled()
      await expect(page.locator('.ix-mural')).toHaveCount(0)
      await expect(page.locator('.ix-lugares button')).toHaveCount(3)
      await shot('mural')
      await tap('Desenho')
      await tap('Gravador')
      await tap('Animação')
      await tap('Testar')
      await see(/Esse programa não faz/)
      await shot('erro')
      await tap('Texto')
      await tap('Testar')
      await see(/Aula concluída/)
      await expect(page.getByRole('img', { name: 'Desenho que se mexe' })).toBeVisible()
      await expect(btn('Ouvir').first()).toBeVisible()
      await shot('fim')
    },
  )
}
