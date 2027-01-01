import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const { chromium } = createRequire(process.env.PLAYWRIGHT_LOCAL + '/package.json')('playwright-core')
const origin = 'https://community-staging-66f2.up.railway.app'
const course = '/cursos/transformando-o-vilao-em-aliado'
const tool = course + '/ferramentas/criar-um-jogo'
const endpoint = '/api/members/courses/transformando-o-vilao-em-aliado/tools'
const accounts = JSON.parse(readFileSync(process.env.ACEITE_CONTAS, 'utf8'))
const id = '44444444-aaaa-4444-8444-444444444444'
const state = {
  active: id,
  children: [{
    id,
    answers: { nome: { first: 'Theo', pronoun: 'ele' }, idade: 8, assunto: [6, 0, 51], exercitar: ['explicar'] },
    source: {},
    games: [],
  }],
  skillLessons: [],
}

const browser = await chromium.launch({ executablePath: process.env.QA_CHROMIUM_PATH || undefined })
let verified = 0
try {
  for (const profile of ['familia', 'admin']) {
    const { email, password } = accounts[profile] ?? {}
    assert.match(email ?? '', /^[^@\s]+@teste\.invalid$/i)
    const context = await browser.newContext({ viewport: { width: 390, height: 820 } })
    try {
      const page = await context.newPage()
      await page.goto(origin + '/login', { waitUntil: 'domcontentloaded' })
      assert.equal(new URL(page.url()).origin, origin)
      const status = await page.evaluate(async (credentials) => {
        const result = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(credentials),
          redirect: 'error',
        })
        return result.status
      }, { email, password })
      assert.equal(status, 200)
      let realToolStatus
      await context.route('**/*', async (route) => {
        const request = route.request()
        if (!['GET', 'HEAD'].includes(request.method())) return route.abort()
        if (request.url() !== origin + endpoint) return route.continue()
        const response = await route.fetch({ maxRedirects: 0 })
        realToolStatus = response.status()
        return realToolStatus === 200
          ? route.fulfill({ status: 200, json: state, headers: { 'cache-control': 'private, no-store' } })
          : route.fulfill({ response })
      })
      const published = await page.goto(origin + course, { waitUntil: 'domcontentloaded' })
      assert.equal(published?.status(), 200)
      console.log(profile, 'curso publicado: 200')
      for (const width of [390, 1024]) {
        await page.setViewportSize({ width, height: 820 })
        const response = await page.goto(origin + tool, { waitUntil: 'domcontentloaded' })
        assert.equal(response?.status(), 200)
        const opener = page.getByRole('button', { name: 'Outro assunto', exact: true })
        const locked = page.getByRole('heading', { name: /ainda não abriu/i })
        await opener.or(locked).first().waitFor({ timeout: 15000 })
        if (await locked.isVisible()) {
          console.log(profile, 'bloqueio curricular confirmado')
          break
        }
        assert.equal(realToolStatus, 200)
        const start = performance.now()
        await opener.click()
        const modal = page.getByRole('dialog', { name: 'Outro assunto' })
        const search = modal.getByRole('searchbox', { name: 'Buscar assunto' })
        await search.waitFor()
        assert.equal(await modal.locator('.gj-theme img[loading=lazy]').count(), 85)
        const foundStart = performance.now()
        await search.fill('tubarões')
        await modal.getByRole('button', { name: 'Fundo do mar' }).click()
        await modal.waitFor({ state: 'hidden' })
        await page.getByRole('button', { name: 'Fundo do mar' }).waitFor()
        await opener.click()
        await search.waitFor()
        assert.equal(await search.inputValue(), '')
        await page.keyboard.press('Escape')
        await modal.waitFor({ state: 'hidden' })
        assert.equal(await opener.evaluate((node) => document.activeElement === node), true)
        console.log(profile, width, 'px: API 200, seleção e foco confirmados; abrir seletor ms', Math.round(foundStart-start))
        verified++
      }
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
assert.ok(verified >= 2, 'A revisão publicada não abriu o seletor nas duas larguras')
