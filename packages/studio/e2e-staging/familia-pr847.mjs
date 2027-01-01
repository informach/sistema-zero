import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire(process.env.PLAYWRIGHT_LOCAL + '/package.json')('playwright-core')

const origin = 'https://community-staging-66f2.up.railway.app'
const course = '/cursos/transformando-o-vilao-em-aliado'
const tool = course + '/ferramentas/criar-um-jogo'
const accounts = JSON.parse(readFileSync(process.env.ACEITE_CONTAS, 'utf8'))
const browser = await chromium.launch({ headless: true, executablePath: process.env.QA_CHROMIUM_PATH || undefined })
const adminOrigin = 'https://admin-staging-f8fe.up.railway.app'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function activateGame() {
  const { email, password } = accounts.admin
  if (!/^[^@\s]+@teste\.invalid$/i.test(email)) throw new Error('A conta administrativa precisa ser fictícia.')
  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    await page.goto(adminOrigin + '/login', { waitUntil: 'domcontentloaded' })
    if (new URL(page.url()).origin !== adminOrigin) throw new Error('Origem administrativa inesperada.')
    async function request(path, method = 'GET', data) {
      return page.evaluate(async ({ path, method, data }) => {
        const r = await fetch(path, {
          method, cache: 'no-store', redirect: 'error',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: data === undefined ? undefined : JSON.stringify(data),
        })
        return { status: r.status, body: await r.json().catch(() => null) }
      }, { path, method, data })
    }
    const login = await request('/api/admin/login', 'POST', { email, password })
    if (login.status !== 200) throw new Error('Autenticação no Admin de staging: HTTP ' + login.status)
    const slug = 'transformando-o-vilao-em-aliado'
    const list = await request('/api/members/courses?q=' + encodeURIComponent('Transformando o vilão em aliado') + '&limit=50')
    if (list.status !== 200 || !Array.isArray(list.body?.items))
      throw new Error('Falha ao ler catálogo do Admin: HTTP ' + list.status)
    const matches = list.body.items.filter((c) => c.slug === slug && c.status === 'published'
      && (c.audience === 'adult' || c.learner === 'parents'))
    if (matches.length !== 1 || !uuid.test(matches[0].id))
      throw new Error('Esperava um único curso publicado e elegível; encontrados: ' + matches.length)
    const path = '/api/members/courses/' + matches[0].id
    const before = await request(path)
    const c = before.body
    if (before.status !== 200 || c.slug !== slug || c.status !== 'published' || !Number.isInteger(c.version))
      throw new Error('Curso ou versão antiga não confirmados.')
    const modules = c.modules
    const fifth = modules.flatMap((m) => m.lessons).filter((l) => l.isPublished)[4]
    const releaseLesson = modules.flatMap((m) => m.lessons)[4]
    if (!fifth || !releaseLesson || fifth.id !== releaseLesson.id || !uuid.test(fifth.id))
      throw new Error('A aula 5 publicada não pôde ser confirmada.')
    const currentTools = c.courseTools ?? { title: 'Use a tela a favor do seu filho', enabled: [], release: {} }
    if (currentTools.enabled.includes('jogo')) {
      if (currentTools.release.jogo !== fifth.id) throw new Error('A ferramenta já está ativa com outro critério.')
      console.log('Admin: ferramenta já habilitada após a aula 5')
      return
    }
    const { title, subtitle, description, status, coverImageUrl, salesPageUrl, version } = c
    const updated = await request(path, 'PATCH', {
      slug, title, subtitle, description, status, coverImageUrl, salesPageUrl, version,
      courseTools: {
        ...currentTools,
        enabled: [...currentTools.enabled, 'jogo'],
        release: { ...currentTools.release, jogo: fifth.id },
      },
    })
    if (updated.status !== 200)
      throw new Error('O Admin recusou a ativação: HTTP ' + updated.status + ' ' +
        (/^[A-Z_]+$/.test(updated.body?.error?.code ?? '') ? updated.body.error.code : ''))
    const after = await request(path)
    if (after.status !== 200 || after.body.status !== status || after.body.slug !== slug ||
        after.body.courseTools?.release?.jogo !== fifth.id ||
        !after.body.courseTools?.enabled.includes('jogo') ||
        JSON.stringify(after.body.modules) !== JSON.stringify(modules))
      throw new Error('Não foi possível confirmar a ativação preservando as aulas.')
    console.log('Admin: ativação confirmada somente neste curso de staging, após a aula 5')
  } finally {
    await context.close()
  }
}

let opened = false
try {
  if (process.env.HABILITAR_JOGO_STAGING === 'yes') await activateGame()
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

      const toolsEndpoint = '/api/members/courses/transformando-o-vilao-em-aliado/tools'
      const fixture = 'Theo QA ' + randomUUID().slice(0, 8)
      let fixtureId
      let canAdd = false
      await context.route('**/*', (route) => {
        const r = route.request()
        if (['GET', 'HEAD'].includes(r.method())) return route.continue()
        if (profile !== 'admin' || r.method() !== 'PUT' || r.url() !== origin + toolsEndpoint)
          return route.abort()
        const command = r.postDataJSON()
        if (canAdd && command.action === 'add' && command.data?.nome?.first === fixture &&
            command.data.nome.pronoun === 'ele' && command.data.idade === 8)
          return route.continue()
        if (fixtureId && command.child === fixtureId && ['first', 'remove'].includes(command.action))
          return route.continue()
        return route.abort()
      })
      async function toolsState() {
        return page.evaluate(async (path) => {
          const r = await fetch(path, { cache: 'no-store', redirect: 'manual' })
          const b = await r.json().catch(() => null)
          return {
            status: r.status,
            code: typeof b?.error?.code === 'string' && /^[A-Z_]+$/.test(b.error.code) ? b.error.code : null,
            children: Array.isArray(b?.children) ? b.children.map((child) => ({
              id: child.id, first: child.answers?.nome?.first,
            })) : [],
          }
        }, toolsEndpoint)
      }
      const state = await toolsState()
      console.log(profile, 'API da ferramenta', state.status, state.code)
      canAdd = profile === 'admin' && state.status === 200 && !state.children.length
      try {
      if (canAdd) {
        const response = await page.evaluate(async ({ path, first }) => {
          const r = await fetch(path, {
            method: 'PUT', redirect: 'error',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'add', data: { nome: { first, pronoun: 'ele' }, idade: 8 } }),
          })
          return r.status
        }, { path: toolsEndpoint, first: fixture })
        if (response !== 200) throw new Error('Ficha fictícia recusada: HTTP ' + response)
        fixtureId = (await toolsState()).children.find((c) => c.first === fixture)?.id
        if (!uuid.test(fixtureId ?? '')) throw new Error('Ficha fictícia não encontrada.')
        canAdd = false
        console.log(profile, 'ficha temporária criada pela API oficial')
      }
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
        await heading.or(locked).or(missing).first().waitFor({ timeout: 12000 })
        if (await locked.isVisible()) {
          console.log(profile, 'bloqueio por conclusão de aula confirmado')
          break
        }
        if (await missing.isVisible()) {
          console.log(profile, 'a rota não foi disponibilizada para esta conta')
          break
        }
        if (!(await heading.count()) && state.status === 404) {
          console.log(profile, 'o curso está acessível, mas o serviço retornou ausência da ferramenta')
          break
        }
        if (!(await heading.count()) || !(await page.locator('.gj-main').count())) {
          console.log(profile, 'regra de acesso apresentou a tela fechada')
          break
        }
        const topic = page.getByRole('button', { name: 'Outro assunto' }).first()
        await topic.waitFor({ timeout: 10000 })
        console.log(profile, width, 'escolha do assunto disponível')
        await topic.click()
        const search = page.getByRole('searchbox', { name: 'Buscar assunto' })
        await search.fill('tubarões')
        await page.getByRole('dialog').getByRole('button', { name: 'Fundo do mar' }).click()
        await page.getByRole('button', { name: /^Memória/ }).first().click()
        await page.getByRole('button', { name: /^Lembra de algumas/ }).first().click()
        const startGame = page.getByRole('button', { name: 'Experimentar antes', exact: true })
        const firstBoard = page.locator('.gj-ready iframe').contentFrame()
        await firstBoard.locator('.home').waitFor({ timeout: 12000 })
        const clickAt = performance.now()
        await startGame.click()
        const board = page.locator('dialog[open] iframe').contentFrame()
        await board.locator('.home').waitFor({ timeout: 12000 })
        console.log(profile, width, 'tabuleiro abriu ms', Math.round(performance.now() - clickAt))
        opened = true
        const text = board.locator('.home')
        if (!(await text.isVisible())) throw new Error('A abertura não apresentou o tabuleiro.')
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
        if (overflow) throw new Error('A ferramenta ficou mais larga que o aparelho.')
        console.log(profile, width, 'abertura sem rolagem horizontal')
        await page.getByRole('button', { name: 'Sair', exact: true }).click()
        await page.locator('dialog[open] iframe').waitFor({ state: 'hidden', timeout: 12000 })
      }
      } finally {
        if (profile === 'admin' && state.status === 200 && !state.children.length) {
          fixtureId = (await toolsState()).children.find((c) => c.first === fixture)?.id
          if (uuid.test(fixtureId ?? '')) {
            const removed = await page.evaluate(async ({ path, child }) => {
              const r = await fetch(path, {
                method: 'PUT', redirect: 'error',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ action: 'remove', child }),
              })
              return r.status
            }, { path: toolsEndpoint, child: fixtureId })
            if (removed !== 200 || (await toolsState()).children.some((c) => c.id === fixtureId)) {
              console.log('Não foi possível remover a ficha fictícia deste teste')
              process.exitCode = 1
            } else console.log('Ficha fictícia removida e estado vazio reconferido')
          }
        }
      }
    } catch (error) {
      console.log(profile, 'aceite incompleto', error.name === 'TimeoutError' ? 'tempo excedido' :
        /^Ficha fictícia recusada: HTTP [0-9]+$/.test(error.message) ? error.message : 'fluxo não confirmado')
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log('Tabuleiro publicado confirmado:', opened ? 'sim' : 'não')
if (!opened) process.exitCode = 1
