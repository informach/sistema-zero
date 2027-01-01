import { borda, entrarNaBorda, lerContas } from '../../packages/studio/e2e-staging/staging'
import { chromium } from '../../packages/studio/node_modules/@playwright/test'

const origin = 'https://community-staging-66f2.up.railway.app'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ timezoneId: 'America/Sao_Paulo' })
  const accounts = lerContas()
  if (!/^https:\/\/api-gateway-staging-[\da-z]+\.up\.railway\.app$/.test(accounts.gateway))
    throw Error('Ambiente diferente da staging')
  for (const role of ['familia', 'admin'] as const) {
    const account = accounts[role]
    if (!account.email.endsWith('@teste.invalid')) throw Error('Use somente a conta de teste.')
    const token = await entrarNaBorda(accounts, account, role)
    const path =
      role === 'admin'
        ? '/members/admin/courses?q=qa&limit=100'
        : '/members/catalog?audience=kids&learner=parents'
    const { status, dados } = await borda(accounts, 'GET', path, undefined, token)
    const rows = [dados?.items, dados?.courses, dados?.data, dados].find(Array.isArray) ?? []
    for (const value of rows) {
      value.slug = value.courseSlug ?? value.slug
    }
    const candidates = rows.filter(
      (row) =>
        /^(?:qa-|teste-|sandbox-|e2e-|staging-)[a-z\d-]+$/.test(row.slug) &&
        (row.learner === 'parents' || row.audience === 'adult' || role === 'familia'),
    )
    console.log(
      'Cursos de teste',
      role,
      status,
      rows.length,
      candidates.map((row) => [
        row.slug,
        row.status,
        row.learner,
        row.hasAccess,
        row.courseTools?.enabled,
      ]),
      rows.filter((row) => !row.slug).length,
      'sem slug',
      rows.filter((row) => row.learner === 'parents').length,
      'para pais',
    )
    if (role !== 'familia') continue
    const course = candidates.find((row) => row.hasAccess)
    if (!course) {
      console.log('Sem curso de teste publicado e com acesso para esta conta.')
      continue
    }
    await page.context().addCookies([
      {
        name: '__Host-sz_member_access',
        value: token,
        url: origin + '/',
        httpOnly: true,
        secure: true,
        sameSite: 'Lax',
      },
    ])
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
    for (let i = 0; i < 3; i++) {
      await page.goto(origin + '/cursos/' + course.slug, { waitUntil: 'commit' })
      await page.getByText(course.title, { exact: true }).first().waitFor({ timeout: 18000 })
      console.log(
        'Curso de teste',
        course.slug,
        await page.evaluate(() => ({
          ms: Math.round(performance.now()),
          bytes: performance
            .getEntriesByType('resource')
            .reduce((n, r) => n + (r as PerformanceResourceTiming).transferSize, 0),
        })),
      )
    }
  }
} finally {
  await browser.close()
}
