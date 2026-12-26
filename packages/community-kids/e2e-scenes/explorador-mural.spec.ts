import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Respeitar a colega, não enviar a senha e encerrar a sessão em tablet compartilhado', async ({
  page,
}, info) => {
  test.setTimeout(120000)
  page.setDefaultTimeout(12000)
  await page.goto('/faca-voce?manifesto=explorador/computacao/12')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const see = (t: RegExp) => expect(page.getByText(t).first()).toBeVisible()
  const shot = (name: string) => page.screenshot({ path: info.outputPath(name + '.png') })
  const passo = async (err: string, pista: RegExp, certo: string, ok: RegExp) => {
    await tap(err)
    await see(pista)
    await tap(certo)
    await see(ok)
  }
  await expect(page.locator('.ix-retrato')).toHaveCount(1)
  await shot('foto')
  await passo('Mostrar já', /Ainda não sabemos/, 'Perguntar', /Ela disse que não quer/)
  await see(/Prefiro que não/)
  await shot('recusa')
  await passo('Foto', /A foto pode ir/, 'Desenho', /Você respeitou/)
  await shot('desenho')
  await tap('Agora outro caso')
  await expect(page.locator('.ix-clube input')).toHaveCount(0)
  await shot('senha')
  await passo('Enviar senha', /Senha é segredo/, 'Parar', /Quem pode ajudar/)
  await passo('Colega', /Um colega também/, 'Adulto de confiança', /Você parou/)
  await tap('Mais um caso')
  await see(/Conta da Debinha/)
  await shot('tablet')
  await passo('Fechar a janela', /A janela fechou/, 'Sair da conta', /Qual apelido/)
  await shot('apelido')
  await passo('Meu nome e minha escola', /Esse nome conta/, 'Raio Azul', /Você saiu da conta/)
  await see(/Aula concluída/)
})
