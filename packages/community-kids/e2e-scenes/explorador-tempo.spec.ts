import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Relógio, dias, semanas e meses em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/17')
    await expect(botao('+15 min')).toBeVisible()
    await foto('inicio')
    for (let i = 0; i < 6; i++) await tap('+15 min')
    await foto('relogio')
    await tap('90')
    await tap('75')
    await tap('Agora outro caso')
    await foto('cal')
    await tap(/^Dia 6$/)
    for (let i = 0; i < 9; i++) await tap('+1 dia')
    await foto('festa')
    await tap('10')
    await tap('9')
    await tap('Agora um desafio')
    await foto('semana')
    const levar = async (origem: string, destino: string) => {
      await tap(origem)
      await tap('Pôr em ' + destino)
    }
    await levar('daqui a 7 dias', 'sexta')
    await levar('daqui a 8 dias', 'sábado')
    await levar('daqui a 9 dias', 'domingo')
    await foto('dias')
    await tap(/Conferir/)
    await foto('anteontem')
    await tap('terça')
    await tap('quinta')
    await tap('Mais um desafio')
    await foto('meses')
    await levar('abril', '30 dias')
    await levar('janeiro', '31 dias')
    await levar('fevereiro', '28 ou 29 dias')
    await levar('junho', '30 dias')
    await levar('dezembro', '31 dias')
    await foto('grupos')
    await tap(/Conferir/)
    await foto('marco')
    await tap('32 de março')
    await tap('1º de abril')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
