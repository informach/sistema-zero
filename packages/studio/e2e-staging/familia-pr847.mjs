import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = 'https://community-staging-66f2.up.railway.app'
const course = '/cursos/transformando-o-vilao-em-aliado'
const tool = course + '/ferramentas/criar-um-jogo'
const accounts = JSON.parse(readFileSync(process.env.ACEITE_CONTAS, 'utf8'))
const browser = await chromium.launch({ headless: true })
let opened = false
try {
  for (const profile of ['familia', 'admin']) {
    const { email, password } = accounts[profile]
    if (!/^[^@\s]+@teste\.invalid$/i.test(email)) {
      console.log(profile, 'a conta indicada não é fictícia; ignorada')
      continue
    }
    const context = await browser.newContext({ viewport: { width: 390, height: 800 } })
    try {
      const page = await context.newPage()
      await page.goto(origin + '/login', { waitUntil: 'domcontentloaded' })
      if (new URL(page.url()).origin !== origin) throw new Error('Origem inesperada')
      const status = await page.evaluate(async (credentials) => {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(credentials),
          redirect: 'error',
        })
        return response.status
      }, { email, password })
      console.log(profile, 'login', status)
      if (status !== 200) continue

      // Depois do login, nenhuma alteração persistente pode sair deste navegador.
      await context.route('**/*', (r) => {
        const request = r.request()
        if (!['GET', 'HEAD'].includes(request.method())) return r.abort()
        return r.continue()
      })
      const state = await page.evaluate(async () => {
        const r = await fetch('/api/members/courses/transformando-o-vilao-em-aliado/tools',
          { cache: 'no-store', redirect: 'manual' })
        const b = await r.json().catch(() => null)
        const code = b?.error?.code
        return [r.status, typeof code === 'string' && /^[A-Z_]+$/.test(code) ? code : null]
      })
      console.log(profile, 'API da ferramenta', ...state)
      const details = await page.goto(origin + course, { waitUntil: 'domcontentloaded' })
      console.log(profile, 'curso', details?.status() ?? 'sem resposta',
          'atalho', await page.locator('a[href$="/ferramentas/criar-um-jogo"]').count())
      for (const width of [390, 1024]) {
        await page.setViewportSize({ width, height: 840 })
        const started = performance.now()
        const response = await page.goto(origin + tool, { waitUntil: 'domcontentloaded' })
        console.log(profile, width, 'rota', response?.status(), 'documento ms', Math.round(performance.now() - started))
        if (!response?.ok() || new URL(page.url()).pathname !== tool) {
          console.log(profile, 'página:', new URL(page.url()).pathname === '/login' ? 'login' : 'indisponível')
          break
        }
        const heading = page.getByRole('heading', { name: 'Criar um jogo', exact: true })
        const locked = page.getByRole('heading', { name: /ainda não abriu/i })
        const missing = page.getByText(/não encontramos esta página|página não encontrada/i).first()
        if (await locked.isVisible()) {
          console.log(profile, 'bloqueio por conclusão de aula confirmado')
          break
        }
        if (await missing.isVisible()) {
          console.log(profile, 'a rota não foi disponibilizada para esta conta')
          break
        }
        if (!(await heading.count()) && state[0] === 404) {
          console.log(profile, 'o curso está acessível, mas o serviço retornou ausência da ferramenta')
          break
        }
        await heading.waitFor({ timeout: 12000 })
        if (!(await heading.count()) || !(await page.locator('.gj-main').count())) {
          console.log(profile, 'regra de acesso apresentou a tela fechada')
          break
        }
        const name = page.getByLabel('Primeiro nome', { exact: false }).first()
        const topic = page.getByRole('button', { name: 'Outro assunto' }).first()
        await name.or(topic).first().waitFor({ timeout: 12000 })
        if (await name.isVisible()) {
          await name.fill('Theo QA')
          await page.getByRole('button', { name: 'Menino', exact: true }).click()
          await page.locator('form').filter({ has: name }).locator('button[type=submit]').click()
        }
        if (!await topic.isVisible()) {
          console.log(profile, 'formulário abriu; esta conta requer ficha ou progresso salvo para jogar')
          break
        }
        await topic.click()
        const search = page.getByRole('searchbox', { name: 'Buscar assunto' })
        await search.fill('tubarões')
        await page.getByRole('dialog').getByRole('button', { name: 'Fundo do mar' }).click()
        await page.getByRole('button', { name: /^Memória/ }).first().click()
        await page.getByRole('button', { name: /^Lembra de algumas/ }).first().click()
        const startGame = page.getByRole('button', { name: /Jogar com|Passar pro/ }).first()
        const firstBoard = page.locator('.gj-ready iframe').contentFrame()
        await firstBoard.locator('.home').waitFor({ timeout: 12000 })
        const clickAt = performance.now()
        await startGame.click()
        const board = page.locator('dialog[open] iframe').contentFrame()
        await board.locator('.home').waitFor({ timeout: 12000 })
        console.log(profile, width, 'tabuleiro abriu ms', Math.round(performance.now() - clickAt))
        opened = true
      }
    } catch (error) {
      console.log(profile, 'aceite incompleto', error.name === 'TimeoutError' ? 'tempo excedido' : 'fluxo não confirmado')
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log('Tabuleiro publicado confirmado:', opened ? 'sim' : 'não')
if (!opened) process.exitCode = 1
