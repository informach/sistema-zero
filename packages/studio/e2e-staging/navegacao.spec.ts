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
const faixa = 'construtor'
const familia = 'https://community-staging-66f2.up.railway.app'
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function preparar(admin: string, child: string) {
  const token = admin
  let after = null
  const libs: any[] = []
  for (let n = 0; n < 25; n++) {
    const q = new URLSearchParams({ limit: '20' })
    if (after) q.set('after', JSON.stringify(after))
    const r = await api(token, '/members/admin/activity-libraries?' + q)
    if (r.status !== 200 || !Array.isArray(r.dados?.items)) {
      registrar('falha lista', { status: r.status, codigo: seg(codigoDoErro(r.dados, r.status)) })
      break
    }
    libs.push(...r.dados.items)
    if (!r.dados.hasMore) break
    after = r.dados.nextCursor
    if (!after) break
  }
  const base = '/members/admin/access-rights/'
  const st = await api(admin, base + 'profiles/' + child)
  confere(st.status === 200 && st.dados.profileId === child)
  const endsAt = new Date(Date.now() + 86400000).toISOString()
  for (const area of areas)
    for (const nivel of ['basico']) {
      const lib = libs.find(
        (l) => l.slug === area + '-' + faixa + '-' + nivel && (l.status ?? l.state) === 'published',
      )
      confere(lib && uuid(lib.id))
      if (
        st.dados.grants.some((g: any) => g.resource?.libraryId === lib.id && g.status === 'active')
      )
        continue
      const r = await borda(
        c,
        'POST',
        base + 'manual-grants',
        {
          operationId: crypto.randomUUID(),
          profileId: child,
          resource: { kind: 'activity_library', libraryId: lib.id, catalogAudience: 'family' },
          actions: ['read', 'start', 'continue', 'execute', 'edit', 'mediate'],
          endsAt,
          reason:
            'Staging — primeira abertura no Family com conta fictícia por 24h, Digitação e Oficina.',
        },
        admin,
      )
      registrar('acesso temporário', { area, nivel, faixa, status: r.status })
      confere(r.status >= 200 && r.status < 300)
      await pausa(800)
    }
}
test('Primeiras aberturas reais no Family', async ({ browser }) => {
  const pessoa = await novaPessoa(browser, 'Family')
  const p = pessoa.page
  try {
    const [adm, a] = await identidades()
    confere(adm.admin && adm.ok && adm.mesmo && a.ok && a.mesmo && !a.admin)
    const child = a.esperado[1].profileId

    await preparar(adm.token, child)
    const seen = await list(a.token, child, 'activity-demos')
    const feitos = new Set(seen.map((x) => x.revisionId + ':' + x.variantId))
    const libs = (await list(a.token, child, 'activity-libraries')).filter(
      (l) => tema.test(l.slug) && l.slug.split('-')[1] === faixa,
    )
    registrar('acervo', { n: libs.length, feitos: seen.length })
    const items: any[] = []
    for (const l of libs) {
      await pausa(1050)
      for (const [pos, x] of (
        await list(a.token, child, 'activity-libraries', l.libraryId)
      ).entries()) {
        confere(uuid(x.revisionId) && x.variants.length === 1 && uuid(x.variants[0].id))
        if (!feitos.has(x.revisionId + ':' + x.variants[0].id))
          items.push({
            pos,
            title: l.title,
            label: l.label,
            app: l.slug.split('-')[0],
            rev: x.revisionId,
            v: x.variants[0].id,
          })
      }
    }
    registrar('inéditas', { n: items.length })
    confere(items.length > 0 && libs.length === 2)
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
      await pausa(1700)
      await p.goto(familia + '/aprender/bibliotecas?crianca=' + child, {
        waitUntil: 'domcontentloaded',
      })
      const ver = p.getByRole('button', {
        name: /^(Procurar bibliotecas liberadas|Ver mais bibliotecas)$/,
      })
      const cards = p.locator('button.sz-card[aria-pressed]')
      await ver.or(cards).first().waitFor({ timeout: 15000 })
      for (let n = 0; n < 5 && (await ver.isVisible()); n++) {
        await ver.click()
        await pausa(900)
      }
      const todas = p.getByRole('button', { name: 'Todas as atividades', exact: true })
      if (await todas.isVisible()) await todas.click()
      await pausa(650)
      const indice = await cards.evaluateAll(
        (l, { title, label }) =>
          l.findIndex(
            (e) =>
              e.querySelector('b')?.textContent === title &&
              (!label || e.textContent?.includes(label)),
          ),
        { title: x.title, label: x.label },
      )
      registrar('cartao', { i, total: await cards.count(), indice })
      confere(indice >= 0)
      const card = cards.nth(indice)
      if ((await card.getAttribute('aria-pressed')) !== 'true') await card.click()
      await pausa(700)
      const item = p
        .locator('section[aria-labelledby="atividades-biblioteca"] tbody tr button')
        .nth(x.pos)
      await item.waitFor({ timeout: 12000 })
      if ((await item.getAttribute('aria-pressed')) !== 'true') await item.click()
      const link = p.getByRole('link', { name: 'Experimentar como adulto', exact: true }).first()
      await link.waitFor({ timeout: 11000 })
      await p
        .locator('section[aria-labelledby="guia-da-ficha"]')
        .getByText(/O guia ajuda a acompanhar/)
        .waitFor({ timeout: 12000 })
      const dest = new URL((await link.getAttribute('href'))!, p.url())
      confere(
        dest.origin === familia &&
          dest.searchParams.get('crianca') === child &&
          dest.searchParams.get('revisao') === x.rev,
      )
      const href = dest.href
      await link.scrollIntoViewIfNeeded()
      await link.evaluate((e) =>
        e.addEventListener(
          'click',
          () => {
            ;(window as any).__clicou = performance.now()
          },
          { once: true },
        ),
      )
      const inicio = Date.now()
      const medir = async (m: string) => {
        const r = await p.waitForResponse(
          (r) => new URL(r.url()).pathname.endsWith('/demonstracoes') && r.request().method() === m,
          { timeout: 11000 },
        )
        const b = await r.json()
        if (i < 2) registrar('leitura', { m, status: r.status(), vazio: b.demo === null })
        const t = r.request().timing()
        return { ms: Math.round(t.responseEnd), status: r.status(), b: b.data ?? b }
      }
      try {
        const get = medir('GET'),
          post = medir('POST')
        const [g, w] = await Promise.all([get, post, link.click()])
        const fim = Date.now() - inicio
        const el = p.locator('.kz-dig:visible,.kz-ofi:visible').first()
        await el.waitFor({ timeout: 16000 })
        const tela = Date.now() - inicio
        await p.waitForFunction(() => !!(window as any).__ready, null, { timeout: 3000 })
        const tempos = await p.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming
          const all = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
          const apis = all.filter((x) => x.name.split('?')[0]?.endsWith('/demonstracoes'))
          const js = all.filter((x) => x.name.includes('/_next/static/') && x.name.includes('.js'))
          const corte = apis.at(-1)?.responseEnd ?? 0
          const fim = (window as any).__ready
          const anotar = (e: PerformanceResourceTiming) =>
            [e.startTime, e.responseEnd, e.transferSize].map(Math.round)
          return {
            doc: [
              nav.responseStart,
              nav.responseEnd,
              nav.domContentLoadedEventEnd,
              nav.loadEventEnd,
            ].map(Math.round),
            api: apis.map(anotar),
            pronto: Math.round(fim - ((window as any).__clicou ?? 0)),
            viaClique: !!(window as any).__clicou,
            scripts: js.length,
            kb: Math.round(js.reduce((a, x) => a + x.transferSize, 0) / 1024),
            tarde: js
              .filter((x) => x.startTime > corte && x.startTime < fim)
              .slice(0, 6)
              .map(anotar),
            entre: js.filter((x) => x.startTime > (apis[0]?.startTime ?? 0) && x.startTime <= corte)
              .length,
          }
        })
        registrar('fases', { i, ...tempos })
        const dados = await el.evaluate((e) => ({
          app: e.matches('.kz-dig') ? 'digitacao' : 'empreendedorismo',
          faixa: e.getAttribute('data-faixa'),
        }))
        const dpl = await p.locator('html').getAttribute('data-dpl-id')
        const ok =
          g.status === 200 &&
          g.b.demo === null &&
          w.status === 200 &&
          uuid(w.b.demoId) &&
          w.b.revisionId === x.rev &&
          w.b.variantId === x.v &&
          dados.app === x.app
        registrar('abertura', {
          i,
          app: x.app,
          deploy: dpl?.slice(0, 10),
          faixa: seg(dados.faixa),
          get: g.ms,
          post: w.ms,
          fim,
          tela,
          ok,
        })
        confere(ok)
        ids.add(w.b.demoId)
        persistidos.push({ href, id: w.b.demoId, app: x.app })
        if (x.app === 'digitacao') {
          const frase = await el
            .locator('.kz-dig-frase')
            .first()
            .getAttribute('aria-label', { timeout: 3500 })
          if (frase && /^[a-z0-9]$/i.test(frase[0]!)) {
            await el.focus()
            await p.keyboard.type(frase[0]!)
            await el.locator('.kz-dig-letra[data-estado=feita]').first().waitFor({ timeout: 3500 })
            registrar('interacao', { i, app: x.app })
          }
        } else {
          const opcao = el.locator('button[aria-pressed=false]:visible').first()
          if (await opcao.isVisible()) {
            await opcao.click()
            await el.locator('button[aria-pressed=true]').first().waitFor({ timeout: 3500 })
            registrar('interacao', { i, app: x.app })
          }
        }
      } catch (err) {
        const txt = await p.locator('body').innerText()
        registrar('falhou', {
          msgs: pessoa.erros
            .slice(-5)
            .map((s) =>
              s.slice(0, 135).replace(/https?:[^ ]+|[\w-]{16,}|[^ ]*@[^ ]*|[0-9]{5,}/g, '*'),
            ),
          tela: [
            'Tentar',
            'Carregando',
            'novamente',
            'conexão',
            'disponível',
            'sessão',
            'experimento',
            'Não foi',
            'erro',
          ].filter((x) => txt.includes(x)),
          i,
          linha: String((err as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1],
        })
        if (++falhas >= 2) break
      }
    }
    let retomadas = 0
    for (const x of persistidos) {
      await pausa(2100)
      const leitura = p.waitForResponse(
        (r) =>
          new URL(r.url()).pathname.endsWith('/demonstracoes') && r.request().method() === 'GET',
        { timeout: 14000 },
      )
      const [r] = await Promise.all([leitura, p.goto(x.href, { waitUntil: 'domcontentloaded' })])
      const b = await r.json()
      confere(r.status() === 200 && b.demo?.demoId === x.id)
      await p
        .locator(x.app === 'digitacao' ? '.kz-dig:visible' : '.kz-ofi:visible')
        .first()
        .waitFor({ timeout: 12000 })
      await p.waitForFunction(() => !!(window as any).__ready, null, { timeout: 3000 })
      registrar('reabertura', {
        app: x.app,
        pronto: await p.evaluate(() => Math.round((window as any).__ready)),
      })
      await p.waitForFunction(() => !!(window as any).__ready, null, { timeout: 3000 })
      registrar('reabertura', {
        app: x.app,
        pronto: await p.evaluate(() => Math.round((window as any).__ready)),
      })
      retomadas++
    }
    const atuais = await list(await entrarNaBorda(c, conta, 'Família'), child, 'activity-demos')
    const confirmados = atuais.filter((x) => ids.has(x.demoId)).length
    registrar('persistencia', {
      confirmados,
      retomadas,
      posts,
      falhas,
      esperados: items.length,
      antes: seen.length,
      depois: atuais.length,
      erros: pessoa.erros.length,
      rede: rede.slice(0, 10),
    })
    confere(
      posts === items.length &&
        retomadas === items.length &&
        !falhas &&
        !pessoa.erros.length &&
        !rede.length &&
        confirmados === items.length &&
        atuais.length === seen.length + items.length,
    )
  } catch (err) {
    registrar('erro', { linha: String((err as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1] })
    throw Error('Falha na verificação')
  } finally {
    await pessoa.contexto.close()
  }
})
