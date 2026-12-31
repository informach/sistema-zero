import { createRequire } from 'node:module'
import {
  codigoDeAcesso,
  entrarNaBorda,
  entrarNoKids,
  lerContas,
  novaPessoa,
} from '../../../packages/studio/e2e-staging/staging'

// Exclusivo para a conta de testes do fluxo de aceite. Sem exportar identidade,
// resposta de API, captura, código de acesso ou conteúdo do progresso.
const { test } = createRequire(new URL('../../../packages/studio/package.json', import.meta.url))(
  '@playwright/test',
) as typeof import('../../../packages/studio/node_modules/@playwright/test')
const familia = 'https://community-staging-66f2.up.railway.app'
const jogo = '/arquipelago'
for (const perfil of ['equipe-kids', 'crianca', 'adulto', 'equipe-familia'] as const) {
  test(perfil, async ({ browser }) => {
    test.setTimeout(360_000)
    const contas = lerContas()
    if (
      !contas.familia.email.endsWith('@teste.invalid') ||
      !contas.admin.email.endsWith('@teste.invalid') ||
      contas.kids !== 'https://community-kids-staging.up.railway.app' ||
      contas.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app'
    )
      throw Error('Revisar endereços de staging')
    const pessoa = await novaPessoa(browser, perfil)
    const { page, contexto } = pessoa
    const etapa = (nome: string) => console.log(perfil, nome)
    const falhas: number[] = []
    let fase = 'login',
      entrada = false,
      salvo = false,
      canvas = false
    let erros = 0
    let workers = 0
    let avatar = 0
    page.on('worker', () => {
      workers++
    })
    page.on('pageerror', () => {
      erros++
    })
    page.on('response', (r) => {
      const url = new URL(r.url())
      if (/model\/gltf-binary/.test(r.headers()['content-type'] ?? '') && r.ok()) avatar++
      if (url.pathname.startsWith('/api/avatar3d/') && r.status() >= 400)
        etapa(`avatar ${r.status()}`)
      if (url.pathname.startsWith('/api/study/')) etapa(`entrada no Kids ${r.status()}`)
      if (!url.pathname.startsWith('/api/arquipelago/')) return
      if (r.status() >= 400) falhas.push(r.status())
      if (url.pathname.endsWith('/salvamento') && r.ok()) salvo = true
      if (/\/entrada-[a-z0-9]+\.js$/.test(url.pathname) && r.ok()) entrada = true
      if (url.pathname.endsWith('/acesso') || url.pathname.endsWith('/salvamento'))
        etapa(`${url.pathname} ${r.request().method()} ${r.status()}`)
    })
    try {
      const acesso = page
        .waitForResponse(
          (r) =>
            new URL(r.url()).pathname === '/api/arquipelago/acesso' &&
            r.request().method() === 'GET' &&
            r.status() === 200,
          { timeout: 150000 },
        )
        .catch(() => null)
      if (perfil === 'adulto' || perfil === 'equipe-familia') {
        const conta = perfil === 'adulto' ? contas.familia : contas.admin
        await page.goto(`${familia}/login`)
        if (new URL(page.url()).origin !== familia) throw Error()
        await page.locator('input[type=email]:visible').first().fill(conta.email)
        await page.locator('input[type=password]:visible').first().fill(conta.password)
        await page.getByRole('button', { name: 'Entrar', exact: true }).click()
        await page.waitForURL((url) => url.origin === familia && url.pathname !== '/login', {
          waitUntil: 'domcontentloaded',
        })
        fase = 'abrir-no-familia'
        await page.goto(familia + jogo, { waitUntil: 'domcontentloaded' })
      } else {
        const equipe = perfil === 'equipe-kids'
        const token = await entrarNaBorda(contas, equipe ? contas.admin : contas.familia, perfil)
        fase = 'codigo'
        const codigo = await codigoDeAcesso(
          contas,
          token,
          equipe ? contas.adminPerfil : contas.criancas[0]!,
          perfil,
        )
        fase = 'abrir-no-kids'
        await entrarNoKids(contas, pessoa, codigo, '/')
        fase = 'navegar após a entrada'
        await page.goto(contas.kids + jogo, { waitUntil: 'domcontentloaded' })
      }
      fase = 'acesso'
      const resp = await acesso
      if (!resp) throw Error()
      const { liberado, motivo } = await resp.json()
      if (!liberado) {
        if (['publico-desligado', 'fora-da-lista'].includes(motivo)) etapa(motivo)
        if (
          (perfil === 'crianca' || perfil === 'adulto') &&
          ['publico-desligado', 'fora-da-lista'].includes(motivo) &&
          !salvo
        ) {
          etapa('acesso limitado pela política do jogo, sem leitura de progresso')
          return
        }
        throw Error()
      }
      fase = 'cena'
      const inicio = Date.now()
      const vista = page.locator('#view:visible, .arq-jogo canvas:visible, canvas:visible').first()
      await vista.waitFor({ timeout: 120000 })
      canvas = true
      const ajuda = page.locator('#help:visible')
      const menu = page.getByRole('button', { name: 'Abrir o menu', exact: true })
      const pular = page.getByRole('button', { name: 'Pular a abertura (segure)' })
      await ajuda.or(menu).or(pular).first().waitFor({ timeout: 90000 })
      etapa(`cena em ms ${Date.now() - inicio}`)
      if (await ajuda.isVisible()) {
        fase = 'apoios e movimento'
        await page.locator('#dial button').first().waitFor({ timeout: 90000 })
        await ajuda.click()
        await page.locator('dialog[open] [data-id=close]').first().click()
        await page.keyboard.down('w')
        await page.waitForTimeout(360)
        await page.keyboard.up('w')
        await page.locator('button[data-id=pause]').first().click()
        await page.locator('dialog[open] [data-id=close]').first().click()
        etapa('aventura com apoios, teclado e pausa')
      } else {
        fase = 'menu clássico'
        if (await pular.isVisible()) {
          await pular.focus()
          await page.keyboard.press('Enter')
        }
        await menu.click({ timeout: 60000 })
        await page.getByRole('button', { name: 'Continuar jogando' }).first().click()
        etapa('clássico com pausa')
      }
      fase = 'reabrir'
      etapa(`isolado ${await page.evaluate(() => window.crossOriginIsolated)}`)
      if (!salvo || !entrada || erros > 0) throw Error()
      salvo = false
      await page.reload({ waitUntil: 'domcontentloaded' })
      await vista.waitFor({ timeout: 90000 })
      await ajuda.or(menu).or(pular).first().waitFor({ timeout: 90000 })
      if (!salvo || erros > 0 || falhas.length > 0) throw Error()
      etapa('reabertura com leitura de progresso')
    } catch {
      throw Error(`Verificar etapa ${fase}`)
    } finally {
      etapa(JSON.stringify({ entrada, canvas, salvo, erros, falhas, workers, avatar }))
      await contexto.close()
    }
  })
}
