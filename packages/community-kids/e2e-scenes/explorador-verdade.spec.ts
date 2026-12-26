import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Frases trocam sem mover os objetos e permitem corrigir a negação', async ({ page }) => {
  test.setTimeout(96000)
  page.setDefaultTimeout(12000)
  await page.goto('/faca-voce?manifesto=explorador/computacao/5')
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap()
  const see = async (s: RegExp) => expect(page.getByText(s).first()).toBeVisible()
  const check = async (art: string, first: boolean, err1: RegExp, err2: RegExp, ok: RegExp) => {
    const pic = page.getByRole('img', { name: art, exact: true })
    await expect(pic).toBeVisible()
    const a = first ? 'Verdadeiro' : 'Falso',
      b = first ? 'Falso' : 'Verdadeiro'
    await tap(b)
    await see(err1)
    await tap(a)
    await expect(page.locator('.ix-paisagem mark')).toHaveText(/NÃO/)
    await expect(pic).toBeVisible()
    await tap(a)
    await see(err2)
    await tap(b)
    await see(ok)
  }
  await check(
    'Robô dentro da caixa',
    true,
    /Olhe onde o robô está/,
    /O robô não saiu/,
    /A primeira frase era/,
  )
  await tap('Agora outro caso')
  await check(
    'Caixa vazia e robô ao lado',
    false,
    /Olhe a caixa/,
    /Leia a frase com/,
    /O robô ficou fora/,
  )
  await tap('Mais um caso')
  await check(
    'Torre azul com 5 blocos e torre amarela com 3 blocos',
    false,
    /Conte os blocos de cada cor/,
    /Esconda o começo/,
    /A torre azul é a mais alta/,
  )
  await expect(page.getByText('Aula concluída', { exact: true }).first()).toBeVisible()
})
