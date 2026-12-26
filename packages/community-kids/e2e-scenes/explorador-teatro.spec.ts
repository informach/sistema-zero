import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('A peça começa vazia e o barco e o balão alcançam a estrela após a segunda escolha', async ({
  page,
}, info) => {
  test.setTimeout(85000)
  page.setDefaultTimeout(11500)
  await page.goto('/faca-voce?manifesto=explorador/computacao/6')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  const see = async (s: RegExp) => expect(page.getByText(s).first()).toBeVisible()
  const goal = page.locator('.ix-alvo-teatro')
  for (const boat of [true, false]) {
    const player = page.locator(boat ? '.ix-navio' : '.ix-balao')
    await expect(player).toBeVisible()
    await expect(goal).toHaveCount(0)
    await tap(boat ? 'Montanha' : 'Mar')
    await see(boat ? /Na montanha falta/ : /Esse fundo mostra/)
    await tap(boat ? 'Mar' : 'Céu')
    await expect(goal).toBeVisible()
    await tap(boat ? 'Subir' : 'Atravessar')
    await see(boat ? /Um barco consegue/ : /O balão precisa/)
    const start = await player.boundingBox()
    const star = await goal.boundingBox()
    await page
      .locator('.fg-painel')
      .first()
      .screenshot({ path: info.outputPath(boat ? 'mar.png' : 'ceu.png') })
    await tap(boat ? 'Atravessar' : 'Subir')
    await see(boat ? /Você juntou o mar/ : /Você combinou céu/)
    await expect
      .poll(async () => {
        const pos = await player.boundingBox()
        if (!pos || !star || !start) return false
        const x = star.x + star.width / 2,
          y = star.y + star.height / 2
        return (
          pos.x < x &&
          x < pos.x + pos.width &&
          pos.y < y &&
          y < pos.y + pos.height &&
          (boat ? pos.x > start.x + 60 : pos.y < start.y - 30)
        )
      })
      .toBe(true)
    if (boat) await tap('Agora outro caso')
  }
  await expect(page.getByText('Aula concluída', { exact: true }).first()).toBeVisible()
})
