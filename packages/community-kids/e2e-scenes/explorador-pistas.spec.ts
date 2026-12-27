import { expect, test } from '@playwright/test'

for (const [w, h] of [
  [390, 844],
  [1280, 800],
] as const) {
  test('Pistas · quatro desafios com erro e nova tentativa em ' + w, async ({ browser }, info) => {
    test.setTimeout(110000)
    const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: true })
    page.setDefaultTimeout(6500)
    const foto = async (nome: string) =>
      page.screenshot({ path: info.outputPath(nome + w + '.png'), animations: 'disabled' })
    const botao = (name: RegExp | string) => page.getByRole('button', { name, exact: true })
    const tap = (name: RegExp | string) => botao(name).tap()

    await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/32')
    const conferir = () => tap(/Conferir/)
    const ligar = async (nome: string, bicho: string) => {
      await tap(nome)
      await tap('Pôr em ' + bicho)
    }
    await expect(botao('Debinha')).toBeVisible()
    await foto('inicio')
    await ligar('Debinha', 'gato')
    await ligar('Dedé', 'cachorro')
    await ligar('Júlio', 'peixe')
    await conferir()
    await foto('troca')
    await ligar('Debinha', 'peixe')
    await ligar('Júlio', 'gato')
    await conferir()
    await tap(/pista 2/i)
    await tap(/pista 1/i)
    await tap('Agora outro caso')
    const par = () => tap('Formar um par')
    await foto('meias')
    await par()
    await foto('primeiro')
    await tap('Separar um par')
    for (let i = 0; i < 5; i++) await par()
    await conferir()
    await par()
    await expect(botao('Formar um par')).toBeDisabled()
    await conferir()
    await tap('par')
    await tap('ímpar')
    await tap('Agora um desafio')
    await foto('quadro')
    const casa = async (f: string, l: number, c: number, antes = 'vazia') => {
      await tap('Escolher: ' + f)
      await tap('Linha ' + l + ', coluna ' + c + ': ' + antes)
    }
    await expect(botao('Linha 1, coluna 1: sol')).toBeDisabled()
    await casa('estrela', 3, 1)
    await casa('lua', 3, 3)
    await casa('estrela', 2, 2)
    await casa('sol', 2, 3)
    await casa('lua', 1, 2)
    await casa('lua', 1, 3)
    await conferir()
    await foto('repetida')
    await casa('estrela', 1, 3, 'lua')
    await conferir()
    await tap('Mais um desafio')
    await foto('caixas')
    await tap('na azul')
    await tap('na vermelha')
    await expect(botao('Fazer de novo')).toBeVisible()
    await page.close()
  })
}
