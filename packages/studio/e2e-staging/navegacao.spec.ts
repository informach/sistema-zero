import { test } from '@playwright/test'
import { novaPessoa, lerContas, entrarNaBorda, borda, registrar, codigoDoErro } from './staging'
const c = lerContas()
const gateway = 'https://api-gateway-staging-9fa3.up.railway.app'
const kids = 'https://community-kids-staging.up.railway.app'
const areas = ['digitacao', 'empreendedorismo']
const faixas = ['inventor', 'arquiteto', 'realizador']
const niveis = ['basico', 'intermediario', 'avancado', 'desafio-final']
const uuid = (s: string) => /^[a-f0-9-]{36}$/i.test(s)
function confere(cond: unknown) {
  if (!cond) throw Error('verificar dados')
}
const seg = (v: any) => (typeof v === 'string' && /^[a-z_]{2,30}$/i.test(v) ? v : null)
const api = (token: string, path: string) => borda(c, 'GET', path, undefined, token)
async function identidades() {
  confere(
    c.kids === kids &&
      c.gateway === gateway &&
      c.familia.email !== c.admin.email &&
      c.admin.userId !== c.familia.userId,
  )
  const todos = []
  for (const equipe of [true, false]) {
    const conta = equipe ? c.admin : c.familia
    confere(conta.email.endsWith('@teste.invalid') && uuid(conta.userId))
    const token = await entrarNaBorda(c, conta, equipe ? 'Equipe' : 'Família')
    const me = await api(token, '/auth/me')
    const u = me.dados?.user
    const perfis = await api(token, '/auth/profiles')
    const lista = perfis.dados?.profiles ?? (Array.isArray(perfis.dados) ? perfis.dados : [])
    const esperado = equipe ? [c.adminPerfil] : c.criancas.slice(0, 2)
    const ok = esperado.every(
      (x) => uuid(x.profileId) && lista.some((p: any) => (p.profileId ?? p.id) === x.profileId),
    )
    registrar('identidade', {
      equipe,
      me: me.status,
      mesmoId: u?.id === conta.userId,
      email: u?.email === conta.email,
      admin: ['admin', 'superadmin'].includes(u?.role),
      perfis: perfis.status,
      ok,
      n: lista.length,
    })
    todos.push({
      token,
      equipe,
      conta,
      esperado,
      ok,
      mesmo: u?.id === conta.userId && u?.email === conta.email,
      admin: ['admin', 'superadmin'].includes(u?.role),
    })
  }
  return todos
}
async function list(token: string, child: string, kind: string, lib = '') {
  const out: any[] = []
  let after = null
  for (let n = 0; n < 30; n++) {
    const query = new URLSearchParams()
    if (lib) query.set('libraryId', lib)
    if (after) query.set('after', JSON.stringify(after))
    const result = await api(token, '/members/parents/children/' + child + '/' + kind + '?' + query)
    const page = result.dados?.page ?? result.dados
    if (result.status !== 200 || !Array.isArray(page?.items)) {
      registrar('erro lista', { kind, status: result.status })
      throw Error('lista')
    }
    out.push(...page.items)
    if (!page.hasMore) return out
    after = page.nextCursor
    confere(after)
  }
  throw Error('truncada')
}
const tema =
  /^(digitacao|empreendedorismo)-(faisca|explorador|construtor|inventor|arquiteto|visionario|realizador)-(basico|intermediario|avancado|desafio-final)$/
const faixa = 'inventor'
const familia = 'https://community-staging-66f2.up.railway.app'
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))
test('Primeiras aberturas reais no Family', async ({ browser }) => {
  const pessoa = await novaPessoa(browser, 'Family')
  const p = pessoa.page
  try {
    const [adm, a] = await identidades()
    confere(adm.admin && adm.ok && adm.mesmo && a.ok && a.mesmo && !a.admin)
    const child = a.esperado[1].profileId

    const seen = await list(a.token, child, 'activity-demos')
    const items = [...seen.slice(0, 3), ...seen.slice(10, 13)]
    confere(items.length === 6)
    const conta = a.conta
    await p.goto(familia + '/meu-computador')
    confere(new URL(p.url()).origin === familia && new URL(p.url()).pathname === '/login')
    await p.locator('input[type=email]').fill(conta.email)
    await p.locator('input[type=password]').fill(conta.password)
    await p.getByRole('button', { name: 'Entrar', exact: true }).click()
    await p.waitForURL((u) => u.origin === familia && u.pathname === '/meu-computador', {
      timeout: 32000,
    })
    await p.locator('button').filter({ hasText: 'Digitação' }).first().waitFor()
    await p.addInitScript(() => {
      const w = window as any
      w.__ready = 0
      w.__long = []
      new PerformanceObserver((l) => {
        for (const x of l.getEntries())
          w.__long.push([Math.round(x.startTime), Math.round(x.duration)])
      }).observe({ type: 'longtask', buffered: true })

      const watch = new MutationObserver(() => {
        const el = document.querySelector<HTMLElement>('.kz-dig,.kz-ofi')
        if (!el || !el.offsetWidth) return
        watch.disconnect()
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            w.__ready = performance.now()
          }),
        )
      })
      watch.observe(document, { childList: true, subtree: true })
    })
    const cache = await pessoa.contexto.newCDPSession(p)
    await cache.send('Profiler.enable')
    const ids = new Set<string>()
    let posts = 0
    p.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/demonstracoes')) posts++
    })
    const persistidos: any[] = []
    let falhas = 0
    let rede: number[] = []
    p.on('response', (r) => {
      if (r.status() >= 400) rede.push(r.status())
    })
    for (const [i, x] of items.entries()) {
      await pausa(1900)
      await cache.send('Network.clearBrowserCache')
      const href =
        familia +
        '/aprender/bibliotecas/experimentar?' +
        new URLSearchParams({ crianca: child, revisao: x.revisionId, variante: x.variantId })
      await cache.send('Profiler.start')
      const get = p.waitForResponse(
        (r) =>
          new URL(r.url()).pathname.endsWith('/demonstracoes') && r.request().method() === 'GET',
        { timeout: 15000 },
      )
      await p.goto(href, { waitUntil: 'domcontentloaded' })
      const r = await get
      const b = await r.json()
      registrar('retomada', { status: r.status(), ativa: !!b.demo })
      confere(r.status() === 200 && b.demo?.demoId === x.demoId)
      await p.waitForFunction(() => !!(window as any).__ready, null, { timeout: 10000 })
      const { profile } = await cache.send('Profiler.stop')
      const scripts = new Map<number, string>()
      const self = new Map<string, number>()
      const sums = new Map<string, number>()
      const label = (frame: any) => {
        const match = frame.url.match(/\/_next\/static\/chunks\/([a-zA-Z0-9_~-]+)\.js/)
        return match ? match[1] : 'other'
      }
      const nodes = new Map(profile.nodes.map((el) => [el.id, el]))
      const dur = profile.samples ?? []
      for (const [i, id] of dur.entries()) {
        const n = nodes.get(id)
        if (!n) continue
        const ms = (profile.timeDeltas?.[i] ?? 0) / 1000
        const f = n.callFrame,
          script = label(f)
        if (script === 'other') continue
        const key = script + '/' + f.lineNumber + '/' + f.columnNumber
        self.set(key, (self.get(key) ?? 0) + ms)
        sums.set(script, (sums.get(script) ?? 0) + ms)
      }
      const top = (m: Map<string, number>) =>
        Array.from(m.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 9)
          .map(([k, v]) => [k, Math.round(v)])
      const dynamic = await p.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .filter((x) => x.startTime > 500 && x.name.includes('/_next/static/chunks/'))
          .map((r) => [
            r.name.split('?')[0]?.split('/').at(-1)?.slice(0, 25),
            Math.round(r.startTime),
            Math.round((r as PerformanceResourceTiming).responseEnd),
            Math.round((r as PerformanceResourceTiming).encodedBodySize / 1024),
          ]),
      )
      registrar('perfil', { i, self: top(self), sums: top(sums), dynamic: dynamic.slice(0, 20) })
      const tempos = await p.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
        const all = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
        const api = all.find((x) => x.name.split('?')[0]?.endsWith('/demonstracoes'))!
        const s = all
          .filter((x) => x.startTime < api.startTime)
          .sort((a, b) => b.responseEnd - a.responseEnd)
        const r = Math.round
        return {
          doc: [
            nav.responseStart,
            nav.responseEnd,
            nav.domContentLoadedEventEnd,
            nav.loadEventEnd,
          ].map(r),
          get: [api.startTime, api.responseEnd].map(r),
          pronto: r((window as any).__ready),
          long: (window as any).__long.slice(0, 12),
          n: s.length,
          kb: r(s.reduce((acc, x) => acc + x.transferSize, 0) / 1024),
          peso: s
            .filter((x) => x.transferSize > 35000 || x.responseEnd >= api.startTime - 160)
            .slice(0, 21)
            .map((x) => [
              x.name.includes('/_next/static/')
                ? x.name.split('?')[0]?.split('/').at(-1)?.slice(0, 19)
                : x.initiatorType,
              r(x.startTime),
              r(x.requestStart),
              r(x.responseStart),
              r(x.responseEnd),
              r(x.transferSize / 1024),
            ]),
        }
      })
      registrar('tempo', { i, ...tempos })
    }
    registrar('final', { erros: pessoa.erros.length, rede, posts })
    confere(!posts && !rede.length)
  } catch (err) {
    registrar('erro', { linha: String((err as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1] })
    throw Error('Falha na verificação')
  } finally {
    await pessoa.contexto.close()
  }
})
