import { expect, type Page, test } from '@playwright/test'
import { type Conta, lerContas, registrar } from './staging'

const origem = 'https://community-staging-66f2.up.railway.app'
async function entrar(p: Page, conta: Conta) {
  const r = await p.request.post(origem + '/api/auth/login', {
    data: { email: conta.email, password: conta.password },
    maxRedirects: 0,
  })
  expect(r.status()).toBe(200)
  await p.goto(origem + '/molda/cenarios', { waitUntil: 'domcontentloaded' })
}
test('isolamento e reversão das ilhas em staging', async ({ browser }) => {
  const { admin, familia } = lerContas()
  const contexto = await browser.newContext()
  const p = await contexto.newPage()
  p.on('response', (r) => {
    const path = new URL(r.url()).pathname
    if (path.startsWith('/api/cenarios/') && r.status() >= 400)
      registrar('falha da oficina', { status: r.status(), metodo: r.request().method })
  })
  await entrar(p, admin)
  const resposta = await p.request.get(origem + '/api/cenarios/espacos', {
    headers: { 'x-sz-viewer': admin.userId },
  })
  expect(resposta.status()).toBe(200)
  const espacos: { tipo: string; id: string }[] = await resposta.json()
  const id = espacos.find((e) => e.tipo === 'oficial')?.id
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) throw Error('Espaço administrativo não encontrado')
  const seletor = p
    .locator('select')
    .filter({ has: p.locator('option[value="' + id + '"]') })
    .first()
  await expect(seletor).toBeVisible({ timeout: 90000 })
  await seletor.selectOption(id)
  registrar('espaço administrativo selecionado')
  const outra = await browser.newPage()
  await entrar(outra, familia)
  for (const rota of ['referencia', 'aventura']) {
    const r = await outra.request.get(origem + '/api/cenarios/espacos/' + id + '/' + rota, {
      headers: { 'x-sz-viewer': familia.userId },
    })
    expect([403, 404]).toContain(r.status())
  }
  await outra.close()
  registrar('acesso comum recusado')
  const clicar = async (name: string) => p.getByRole('button', { name, exact: true }).click()
  await clicar('Abrir ilhas do Arquipélago')
  await expect(p.getByText(/Arraste para girar/)).toBeVisible({ timeout: 90000 })
  // Só iniciar com rascunho limpo e a composição original ativa.
  await expect(p.getByText(/Base d6138eb8ee · R\d+ · 0 alterações/)).toBeVisible()
  await clicar('Comparar com staging')
  const texto = await p.getByText(/Faísca e Bosque · ativa/).innerText()
  const anterior = Number(/ativa R(\d+)/.exec(texto)?.[1])
  expect(Number.isInteger(anterior)).toBe(true)
  await expect(p.getByRole('button', { name: 'Sem mudanças' })).toBeDisabled()
  await clicar('Cancelar')
  async function jogo(n: number) {
    const j = await contexto.newPage()
    j.on('response', (r) => {
      if (new URL(r.url()).pathname === '/api/cenarios/jogo/aventura')
        registrar('leitura no jogo', { status: r.status() })
    })
    await j.goto(origem + '/arquipelago', { waitUntil: 'domcontentloaded' })
    await expect(j.locator('[data-composicao]')).toHaveAttribute('data-composicao', String(n), {
      timeout: 120000,
    })
    await expect(j.locator('#view')).toHaveCount(1, { timeout: 120000 })
    registrar('cliente carregado', { revisao: n })
    return j
  }
  const antiga = await jogo(anterior)
  await p.bringToFront()
  await p.getByRole('slider').first().press('ArrowRight')
  await clicar('Guardar rascunho')
  await expect(p.getByText(/R\d+ · 1 alteração$/)).toBeVisible()
  await clicar('Comparar com staging')
  await expect(p.getByText(/f03\/1 · original → 0,?\.?25, 0 m/)).toBeVisible()
  await expect(
    p.getByText('Faísca e Bosque · ativa R' + anterior + ' ·', { exact: false }),
  ).toBeVisible()
  const volta = p.getByLabel('Versão para a próxima sessão')
  let nova: Page | undefined
  try {
    await clicar('Publicar em staging')
    await expect(p.getByText(new RegExp('Revisão ' + (anterior + 1) + ' confirmada'))).toBeVisible()
    await expect(antiga.locator('[data-composicao]')).toHaveAttribute(
      'data-composicao',
      String(anterior),
    )
    await antiga.close()
    nova = await jogo(anterior + 1)
    registrar('nova sessão confirmada')
  } finally {
    await p.bringToFront()
    if (await p.getByRole('button', { name: 'Comparar com staging' }).isVisible())
      await clicar('Comparar com staging')
    await expect(
      p.getByText('Faísca e Bosque · ativa R' + (anterior + 1) + ' ·', { exact: false }),
    ).toBeVisible()
    await volta.selectOption(String(anterior))
    await clicar('Restaurar em staging')
    await expect(p.getByText(new RegExp('Revisão ' + (anterior + 2) + ' confirmada'))).toBeVisible()
    registrar('composição restaurada')
    await clicar('Posição original')
    await clicar('Guardar rascunho')
    await expect(p.getByText(/R\d+ · 0 alterações/)).toBeVisible()
  }
  if (nova)
    await expect(nova.locator('[data-composicao]')).toHaveAttribute(
      'data-composicao',
      String(anterior + 1),
    )
  await jogo(anterior + 2)
  registrar('reversão confirmada no cliente')
})
