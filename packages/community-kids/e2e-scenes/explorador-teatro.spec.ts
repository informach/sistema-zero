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
    // A moldura muda de escala durante a transição. Meça tudo no mesmo quadro,
    // nas coordenadas do palco, inclusive quando o navegador reduz o movimento.
    const quadro = () =>
      player.evaluate((peca) => {
        const palco = peca.closest('svg')
        const alvo = palco?.querySelector('.ix-alvo-teatro')
        if (!palco || !alvo) throw new Error('Palco sem estrela')
        const area = palco.getBoundingClientRect()
        const objeto = peca.getBoundingClientRect()
        const estrela = alvo.getBoundingClientRect()
        const x = estrela.x + estrela.width / 2
        const y = estrela.y + estrela.height / 2
        return {
          x: ((objeto.x - area.x) * palco.viewBox.baseVal.width) / area.width,
          y: ((objeto.y - area.y) * palco.viewBox.baseVal.height) / area.height,
          chegou: objeto.left < x && x < objeto.right && objeto.top < y && y < objeto.bottom,
          parado: peca.getAnimations().every((a) => a.playState === 'finished'),
        }
      })
    const start = await quadro()
    expect(start.chegou).toBe(false)
    await page
      .locator('.fg-painel')
      .first()
      .screenshot({ path: info.outputPath(boat ? 'mar.png' : 'ceu.png') })
    await tap(boat ? 'Atravessar' : 'Subir')
    await see(boat ? /Você juntou o mar/ : /Você combinou céu/)
    await expect
      .poll(async () => {
        const pos = await quadro()
        const avancou = boat ? pos.x > start.x + 200 : pos.y < start.y - 75
        return pos.parado && pos.chegou && avancou
      })
      .toBe(true)
    if (boat) await tap('Agora outro caso')
  }
  await expect(page.getByText('Aula concluída', { exact: true }).first()).toBeVisible()
})
