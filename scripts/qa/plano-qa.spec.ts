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
    const slug = 'transformando-o-vilao-em-aliado'
    const { status, dados } = await borda(
      accounts,
      'GET',
      '/members/courses/' + slug,
      undefined,
      token,
    )
    const course = dados?.course ?? dados
    console.log('Curso indicado, leitura da Família', status, course?.courseTools?.enabled ?? [])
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
    const coursePath = '/cursos/' + slug
    const planPath = coursePath + '/ferramentas/plano-telas-aliadas'
    if (status !== 200 || !course)
      throw new Error('A conta da Família precisa abrir o curso na staging para medir três vezes.')
    const paths = [coursePath]
    const available =
      course.courseTools?.enabled?.includes('plano') && course.courseTools?.gates?.plano?.open
    if (available) paths.push(planPath)
    else {
      const reason =
        'Frase de hoje: não medida. O plano ainda está indisponível para a conta de teste na staging.'
      console.log(reason)
      if (process.env.GITHUB_STEP_SUMMARY)
        appendFileSync(process.env.GITHUB_STEP_SUMMARY, reason + '\n')
    }
    for (const path of paths) {
      const target = path === coursePath ? 'main h1' : '.pl-today [data-first]'
      const samples = []
      for (let i = 0; i < 3; i++) {
        const nav = await page.goto(origin + path, { waitUntil: 'commit', timeout: 40000 })
        if (!nav?.ok() || new URL(page.url()).pathname.replace(/\/$/, '') !== path) {
          throw new Error(
            'A página não abriu para a conta de teste. Faltam medidas de ' +
              (path === coursePath ? 'curso' : 'frase') +
              '.',
          )
        }
        const el = page.locator(target).first()
        if (
          !(await el.waitFor({ timeout: 18000 }).then(
            () => true,
            () => false,
          ))
        ) {
          throw new Error('O conteúdo esperado não apareceu para a conta de teste.')
        }
        if (
          path === coursePath &&
          !(await el.innerText()).toLocaleLowerCase('pt-BR').includes('vilão em aliado')
        ) {
          throw new Error('O título que apareceu não é o do curso indicado.')
        }
        const sample = await el.evaluate(async (n) => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          )
          const rect = n.getBoundingClientRect()
          const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
          return {
            ms: Math.round(performance.now()),
            ttfb: Math.round(nav.responseStart),
            visible: rect.top >= 0 && rect.bottom <= innerHeight,
            bytes:
              nav.transferSize +
              performance
                .getEntriesByType('resource')
                .reduce((n, r) => n + (r as PerformanceResourceTiming).transferSize, 0),
          }
        })
        if (!Number.isFinite(sample.ms) || sample.ms <= 0 || (path === planPath && !sample.visible))
          throw new Error('A tela não ficou visível para a medida.')
        samples.push(sample.ms)
        console.log('Abertura', path === coursePath ? 'curso' : 'frase', sample)
      }
      if (samples.length !== 3) throw new Error('A medição precisa de três aberturas válidas.')
      const median = [...samples].sort((a, b) => a - b)[1]
      if (median === undefined) throw new Error('Faltou a abertura central.')
      if (path === planPath && median > 2500)
        throw new Error('A frase ultrapassou 2,5 segundos na staging.')

      console.log('Mediana', path === coursePath ? 'curso' : 'frase', median)
    }
  }
} finally {
  await browser.close()
}
