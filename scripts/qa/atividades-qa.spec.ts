import { appendFileSync } from 'node:fs'
import { borda, entrarNaBorda, lerContas } from '../../packages/studio/e2e-staging/staging'
import { chromium } from '../../packages/studio/node_modules/@playwright/test'

const origin = 'https://community-staging-66f2.up.railway.app'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ timezoneId: 'America/Sao_Paulo' })
  const accounts = lerContas()
  if (!/^https:\/\/api-gateway-staging-[\da-z]+\.up\.railway\.app$/.test(accounts.gateway))
    throw Error('Ambiente diferente da staging')
  for (const role of ['familia'] as const) {
    const account = accounts[role]
    if (!account.email.endsWith('@teste.invalid')) throw Error('Use somente a conta de teste.')
    const token = await entrarNaBorda(accounts, account, role)
    const slug = 'teste-atividades-familia'
    const { status, dados } = await borda(
      accounts,
      'GET',
      '/members/courses/' + slug,
      undefined,
      token,
    )
    const course = dados?.course ?? dados
    console.log('Curso isolado de atividades, leitura da Família', status)
    if (status === 403 || status === 404) {
      console.log(
        'Sem acesso ao curso isolado. Não foi possível medir as atividades com essa conta. Nenhum outro curso será usado.',
      )
      continue
    }
    if (status !== 200 || course?.slug !== slug)
      throw Error('Não foi possível verificar o curso isolado')
    const lessons = course.modules.flatMap(
      (m: { lessons: { id: string; locked: boolean }[] }) => m.lessons,
    )
    const lesson = lessons.find((l: { locked: boolean }) => !l.locked)
    if (!lesson || !/^[0-9a-f-]+$/i.test(lesson.id)) throw Error('Sem aula de teste disponível')
    await page.goto(origin + '/login', { waitUntil: 'domcontentloaded', timeout: 45000 })
    if (new URL(page.url()).origin !== origin) throw new Error('A entrada saiu da staging')
    const statusLogin = await page.evaluate(
      async (body) =>
        (
          await fetch('/api/auth/login', {
            method: 'POST',
            cache: 'no-store',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          })
        ).status,
      { email: account.email, password: account.password },
    )
    console.log('Sessão de teste da Família', statusLogin)
    if (statusLogin !== 200) throw Error('Não foi possível abrir a sessão de teste')
    await page.setViewportSize({ width: 360, height: 640 })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 200000,
      uploadThroughput: 93750,
      connectionType: 'cellular4g',
    })
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const path = '/cursos/' + slug + '/aulas/' + lesson.id
    const samples: number[] = []
    for (let i = 0; i < 3; i++) {
      const nav = await page.goto(origin + path, { waitUntil: 'commit', timeout: 45000 })
      if (!nav?.ok() || new URL(page.url()).pathname !== path)
        throw Error('Aula de teste não abriu')
      await page.locator('[data-lesson] header').first().waitFor({ timeout: 30000 })
      console.log('Barra da aula (ms)', await page.evaluate(() => Math.round(performance.now())))
      const button = page
        .locator(
          '.fa-lesson .fa-options button:enabled,.fa-lesson .fa-methods button:enabled,.fa-lesson .fa-chip:enabled,.fa-lesson .fa-next:enabled',
        )
        .first()
      if (
        !(await button.isVisible()) &&
        !(await button.waitFor({ timeout: 12000 }).then(
          () => true,
          () => false,
        ))
      ) {
        console.log('Sem atividade pronta na abertura da aula isolada. Sem medida de toque.')
        break
      }
      await button.click({ trial: true })
      samples.push(await page.evaluate(() => Math.round(performance.now())))
    }
    if (samples.length === 3)
      console.log('Toque em 4G, em ms', samples, 'mediana', samples.toSorted((a, b) => a - b)[1])
  }
} finally {
  await browser.close()
}
