import { test } from '@playwright/test'
import {
  bff,
  borda,
  codigoDeAcesso,
  controles,
  entrarNaBorda,
  entrarNoKids,
  foto,
  lerContas,
  novaPessoa,
  registrar,
} from './staging'

type Json = Record<string, unknown>
const objeto = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

test('descoberta: a oficina Python de QA e o projeto guardado da equipe', async ({ browser }) => {
  test.setTimeout(20 * 60_000)
  const contas = lerContas()
  const admin = await entrarNaBorda(contas, contas.admin, 'admin')
  const r = await borda(
    contas,
    'GET',
    '/members/admin/courses?q=python&limit=100',
    undefined,
    admin,
  )
  const cursos = ((r.dados?.items as Json[] | undefined) ?? []).filter((c) =>
    /oficina-python|python/i.test(String(c.slug)),
  )
  registrar('cursos-q-python', {
    cursos: cursos.map((c) => ({
      id: c.id,
      slug: c.slug,
      status: c.status,
      audience: c.audience,
      modality: c.modality,
    })),
  })
  const qa = cursos.find((c) => c.slug === 'qa-staging-2026-10-23-oficina-python')
  const aulas: Json[] = []
  if (qa) {
    const d = await borda(
      contas,
      'GET',
      `/members/admin/courses/${String(qa.id)}`,
      undefined,
      admin,
    )
    const juntar = (no: unknown) => {
      if (Array.isArray(no)) return no.forEach(juntar)
      if (!objeto(no)) return
      if (Array.isArray(no.lessons)) for (const a of no.lessons) if (objeto(a)) aulas.push(a)
      for (const v of Object.values(no)) if (Array.isArray(v) || objeto(v)) juntar(v)
    }
    juntar(d.dados)
    const meta = objeto(d.dados) ? d.dados.metadata : null
    registrar('curso-qa', {
      chaves: objeto(d.dados) ? Object.keys(d.dados) : null,
      metadata: meta,
      aulas: aulas.map((a) => ({
        id: a.id,
        titulo: a.title,
        status: a.status,
        chaves: Object.keys(a),
      })),
    })
    for (const aula of aulas) {
      const c = await borda(
        contas,
        'GET',
        `/members/admin/lessons/${String(aula.id)}/content`,
        undefined,
        admin,
      )
      const texto = JSON.stringify(c.dados ?? {})
      const blocos: Json[] = []
      const visitar = (no: unknown) => {
        if (Array.isArray(no)) return no.forEach(visitar)
        if (!objeto(no)) return
        if (
          typeof no.kind === 'string' &&
          typeof no.id === 'string' &&
          ('config' in no || 'data' in no || 'content' in no)
        )
          blocos.push({
            id: no.id,
            kind: no.kind,
            release: /"releaseId":"([^"]+)"/.exec(JSON.stringify(no))?.[1] ?? null,
            objetivos: (JSON.stringify(no).match(/"objectives?"/g) ?? []).length,
          })
        for (const v of Object.values(no)) if (Array.isArray(v) || objeto(v)) visitar(v)
      }
      visitar(c.dados)
      registrar('aula-qa', {
        aula: aula.id,
        status: c.status,
        chaves: objeto(c.dados) ? Object.keys(c.dados) : null,
        tamanho: texto.length,
        blocos,
        trecho: texto.slice(0, 1500),
      })
    }
  }

  const equipe = await novaPessoa(browser, 'equipe')
  await entrarNoKids(
    contas,
    equipe,
    await codigoDeAcesso(contas, admin, contas.adminPerfil, 'equipe'),
  )
  await equipe.page.waitForTimeout(4_000)
  const abrir = equipe.page.getByRole('button', { name: 'Abrir: Coleta da família' })
  if (await abrir.isVisible().catch(() => false)) {
    await abrir.click()
    await equipe.page.waitForTimeout(15_000)
    await foto(equipe.page, 'equipe-coleta')
    registrar('coleta', {
      url: new URL(equipe.page.url()).pathname + new URL(equipe.page.url()).search,
      texto: (await equipe.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800),
    })
  } else registrar('coleta', { visivel: false, controles: await controles(equipe.page) })

  for (const caminho of ['/oficinas', '/mural-dos-criadores']) {
    await equipe.page.goto(`${contas.kids}${caminho}`)
    await equipe.page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => undefined)
    await foto(equipe.page, `equipe${caminho.replaceAll('/', '-')}`)
    registrar('pagina', {
      caminho,
      controles: await controles(equipe.page, 'main'),
      links: await equipe.page
        .locator('main a[href]')
        .evaluateAll((as) =>
          as.map((a) => (a as HTMLAnchorElement).getAttribute('href')).slice(0, 60),
        ),
    })
  }
  for (const aula of aulas.slice(0, 3)) {
    await equipe.page.goto(`${contas.kids}/oficinas/aulas/${String(aula.id)}`)
    await equipe.page.waitForTimeout(12_000)
    await foto(equipe.page, `equipe-aula-${String(aula.id).slice(0, 8)}`)
    registrar('aula-na-tela', {
      aula: aula.id,
      url: new URL(equipe.page.url()).pathname,
      controles: await controles(equipe.page, 'main'),
      texto: (await equipe.page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 800),
    })
  }
  const g = await bff(equipe.page, '/api/members/gamification/me')
  registrar('fim', { gam: g.status })
})
