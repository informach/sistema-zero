import { test, type Page } from '@playwright/test'
import {
  lerContas,
  entrarNaBorda,
  borda,
  registrar,
  codigoDoErro,
  codigoDeAcesso,
  novaPessoa,
} from './staging'
const c = lerContas()
const gateway = 'https://api-gateway-staging-9fa3.up.railway.app'
const kidsURL = 'https://community-kids-staging.up.railway.app'
const areas = ['digitacao', 'empreendedorismo']
const grupoFaixas = ['inventor', 'arquiteto', 'realizador']
const niveis = ['basico', 'intermediario', 'avancado', 'desafio-final']
const uuid = (s: string) => /^[a-f0-9-]{36}$/i.test(s)
function confere(cond: unknown) {
  if (!cond) throw Error('verificar dados')
}
const seg = (v: any) => (typeof v === 'string' && /^[a-z_]{2,30}$/i.test(v) ? v : null)
const api = (token: string, path: string) => borda(c, 'GET', path, undefined, token)
async function identidades() {
  confere(
    c.kids === kidsURL &&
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
async function catalogo(token: string) {
  const cursos: any[] = []
  for (const area of areas) {
    const r = await api(token, '/members/admin/courses?limit=50&q=' + area)
    const itens = r.dados?.items ?? []
    registrar('cursos', {
      area,
      status: r.status,
      n: itens.length,
      realizador: itens
        .filter((i: any) => i.slug?.startsWith(area + '-realizador'))
        .map((i: any) => ({
          exato: i.slug === area + '-realizador',
          aud: seg(i.audience),
          status: seg(i.status),
          aluno: seg(i.learner),
          origem: seg(i.origin ?? i.courseOrigin),
          destino: seg(i.destination),
        })),
    })
    cursos.push(...itens)
  }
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
  registrar('acervo', {
    total: libs.length,
    ids: libs.filter((l) => uuid(l.id)).length,
    libraryIds: libs.filter((l) => uuid(l.libraryId)).length,
  })
  for (const faixa of grupoFaixas)
    for (const area of areas) {
      const a = libs.filter(
        (l) =>
          niveis.includes(l.slug?.replace(area + '-' + faixa + '-', '')) &&
          l.slug?.startsWith(area + '-' + faixa + '-'),
      )
      registrar('bibliotecas', {
        area,
        faixa,
        n: a.length,
        estados: a.map((i) => seg(i.status ?? i.state)),
      })
    }
  return { cursos, libs }
}
function diagnostico(r: any) {
  const s = String(r.dados?.error?.message ?? r.dados?.message ?? '')
  return {
    status: r.status,
    codigo: seg(codigoDoErro(r.dados, r.status)),
    tipos: [
      'sessão própria',
      'regular',
      'equipe autorizada',
      'administração',
      'token interno',
      'permissão insuficiente',
      'conta inativa',
      'sem permissão',
      'obrigatór',
      'não autorizado',
      'bloqueada',
      'direitos',
      'negado',
      'próprio',
      'perfil',
      'acesso',
      'suporte',
    ].filter((x) => s.toLowerCase().includes(x)),
  }
}
const base = '/members/admin/access-rights/'
test('auditar cursos, aulas e licenças Realizador em staging', async () => {
  try {
    const contas = await identidades()
    const adm = contas[0]!
    confere(adm.equipe && adm.admin && contas.every((x) => x.ok && x.mesmo))

    confere(Date.now() < Date.parse('2027-01-01T00:00:00Z'))
    const a = contas[1]!
    confere(!a.equipe && !a.admin && a.conta.userId === c.familia.userId)
    const vencimento = new Date(Date.now() + 24 * 3600 * 1000).toISOString()
    const r = await borda(
      c,
      'POST',
      '/members/admin/entitlements',
      { mode: 'all_courses', userId: a.conta.userId, expiresAt: vencimento },
      adm.token,
    )
    registrar('adulto de teste', {
      ...diagnostico(r),
      quantidade: r.dados?.granted?.length,
      vencimento,
    })
    const { cursos, libs } = await catalogo(adm.token)
    const bibliotecas = libs.filter((l) =>
      areas.some((area) => niveis.some((n) => l.slug === area + '-realizador-' + n)),
    )
    for (const a of contas) {
      for (const perfil of a.esperado) {
        const r = await api(adm.token, base + 'profiles/' + perfil.profileId)
        const grants = r.dados?.grants ?? []
        registrar('licenças', {
          equipe: a.equipe,
          status: r.status,
          validas: bibliotecas.filter((l) =>
            grants.some((g: any) => g.resource?.libraryId === l.id && g.status === 'active'),
          ).length,
        })
      }
    }
    for (const area of areas) {
      const slug = area + '-realizador'
      const id = cursos.find((i) => i.slug === slug)?.id
      confere(uuid(id))
      const ficha = await api(adm.token, '/members/admin/courses/' + id)
      const d = ficha.dados?.course ?? ficha.dados
      registrar('publicação', {
        area,
        status: seg(d.status),
        origem: seg(d.origin),
        trava: d.sequentialLock,
        video: d.videoBeforeActivity,
        aulas: ficha.dados?.modules
          ?.flatMap((m: any) => m.lessons ?? [])
          .filter((l: any) => l.isPublished).length,
      })
      for (const a of contas) {
        const v = await api(a.token, '/members/courses/' + slug + '?audience=adult')
        const curso = v.dados?.course ?? v.dados
        const links = (curso?.modules ?? []).flatMap((m: any) => m.lessons ?? [])
        registrar('curso', {
          equipe: a.equipe,
          area,
          ...diagnostico(v),
          n: links.length,
          travadas: links.filter((l: any) => l.locked).length,
          previa: curso?.mode === 'content_preview',
        })
        for (const [i, l] of links.entries()) {
          if (l.locked || !uuid(l.id)) continue
          const r = await api(
            a.token,
            '/members/courses/' + slug + '/lessons/' + l.id + '?audience=adult',
          )
          const aula = r.dados?.lesson ?? r.dados
          const config = (aula?.blocks ?? [])
            .flatMap((b: any) => b.content?.activity?.momentos ?? [])
            .map((m: any) => m.interaction?.config)
          registrar('aula API', {
            area,
            i,
            equipe: a.equipe,
            ...diagnostico(r),
            secoes: aula?.sections?.length,
            praticas: config.filter(
              (c: any) =>
                c?.band === 'realizador' &&
                c.apps?.includes(area === 'digitacao' ? 'Digitação' : 'Oficina de Ideias'),
            ).length,
          })
        }
      }
    }
  } catch {
    throw Error('verificar resultado da auditoria')
  }
})

const familia = 'https://community-staging-66f2.up.railway.app'
const kids = 'https://community-kids-staging.up.railway.app'
const apps = ['digitacao', 'empreendedorismo'] as const
type App = (typeof apps)[number]
const dicas = {
  digitacao: /digitação|digitar/i,
  empreendedorismo: /empreendedorismo|oficina de ideias/i,
}
const boards = { digitacao: '.kz-dig', empreendedorismo: '.kz-ofi' }
const faixas = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
function local(p: Page) {
  const path = new URL(p.url()).pathname
  return (
    [
      '/login',
      '/perfis',
      '/boas-vindas',
      '/meu-computador',
      '/aprender',
      '/trilhas',
      '/bibliotecas',
      '/atividades',
      '/estudio',
      '/cursos',
      '/perfil',
      '/criar',
      '/consentimento',
      '/termos',
      '/verificacao',
      '/',
      '/entrar',
    ].find((x) => path === x || path.startsWith(x + '/')) ?? 'outra'
  )
}
async function estado(p: Page) {
  const t = await p
    .locator('body')
    .innerText({ timeout: 2500 })
    .catch(() => '')
  return {
    local: local(p),
    botoes: await p.locator('button').count(),
    links: await p.locator('a').count(),
    alertas: await p.locator('[role=alert]').count(),
    vazio: !t.trim(),
    titulos: await p.locator('h1,h2').count(),
    seletores: await p.locator('button[aria-pressed]').count(),
    relacionados: await p.locator('a[href*="crianca="]').count(),
    codigos: await p.evaluate(() =>
      Array.from(
        document.querySelectorAll(
          'main [role=alert],main h1,main h2,main [role=status],main button',
        ),
      )
        .slice(0, 30)
        .map((a) => [...a.classList].filter((x) => /^(?:kz|sz)-[a-z-]+$/.test(x)).slice(0, 2))
        .flat()
        .filter((e, i, a) => i === a.indexOf(e)),
    ),
    tags: [
      'apelido',
      'boas-vindas',
      'certificado',
      'seu nome',
      'conhecer',
      'primeiro acesso',
      'confirme',
      'acesso',
      'seu perfil',
      'privacidade',
      'plano',
      'pagamento',
      'outro perfil',
      'escolher outra etapa',
      'não abre agora',
      'entrar',
      'prévia',
      'equipe',
      'indisponível',
      'próxima parte',
      'aula',
      'atividade',
      'aceitar',
      'autorizar',
      'não foi possível',
      'algo deu errado',
      'não encontramos',
      'não encontrada',
      'bloqueado',
      'expirou',
      'não deu',
      'não veio agora',
      'estrelas estão guardadas',
      'ver mais bibliotecas',
      'nenhuma biblioteca',
      'incluída no acesso',
      'liberada para',
      'conferindo as bibliotecas',
      'está demorando',
      'ver o pacote',
      'esta biblioteca não está',
      'nenhuma sugestão',
      'nenhuma demonstração',
      'application error',
      '404',
      'não está',
      'tentar novamente',
      'outra atividade',
      'tentar de novo',
      'indisponível',
      'carregando',
      'biblioteca',
      'nenhuma',
      'cadastre',
      'página',
      'não existe',
      'próprio responsável',
      'atividade não',
      'tela',
      'não achamos',
      'não abriu',
      'ainda não',
      'não pode',
      'voltar',
      'algo',
      'perfil',
      'começar',
      'abrir',
      'nada',
      'não foi',
      'problema',
      'não conseguimos',
      'carregar',
      'tudo',
      'olhando para',
      'ver mais',
      'assinatura',
      'conta',
      'não tem',
      'nova criança',
      'família',
      'desafio',
      'experimente',
      'sua turma',
      'seu pacote',
      'jogar',
      'desbloquear',
      'programas',
      'vazio',
      'recarregar',
      'nesta trilha',
      'precisa',
      'acessar',
      'escolha',
      'mapa',
      'liberada',
      'criança',
      'aluno',
      'entrar',
      'houve',
      'voltamos',
      'em breve',
    ].filter((k) => t.toLowerCase().includes(k)),
  }
}
async function go(p: Page, path: string) {
  const u = new URL(path, p.url())
  if (![familia, kids].includes(u.origin) || u.origin !== new URL(p.url()).origin) throw Error()
  const response = await p.goto(u.href, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1600)
  return response?.status()
}
async function entrarPeloLink(p: Page, site: string) {
  const resp = await p.goto(site + '/meu-computador')
  const dpl = (await resp?.text())?.match(/data-dpl-id="([0-9a-f]{40})"/)?.[1]
  registrar('deploy', {
    sistema: site === kids ? 'Kids' : 'Family',
    versao: dpl?.slice(0, 10) ?? '?',
  })
}
async function quadro(p: Page, app: App, onde: string) {
  const el = p.locator(boards[app] + ':visible').first()
  await el.waitFor({ timeout: 9500 })
  await p.evaluate(() => document.fonts.ready)
  const dados = await el.evaluate((e) => {
    const r = e.getBoundingClientRect()
    const f = e.getAttribute('data-faixa')
    return {
      faixa: f && /^[a-z]{5,14}$/.test(f) ? f : '?',
      largura: r.width,
      altura: r.height,
      fora: Math.round(Math.max(0, -r.x, r.right - innerWidth)),
      lateral: Math.max(0, e.scrollWidth - e.clientWidth),
      cartoes: e.querySelectorAll('.kz-carta').length,
      artes: e.querySelectorAll('img,svg').length,
      fontes: [...document.fonts]
        .filter((f) => f.status === 'loaded' && /nunito|baloo/i.test(f.family))
        .map((f) => f.family.split('_')[0]),
      quebradas: [...e.querySelectorAll('img')].filter((i) => i.complete && !i.naturalWidth).length,
      teclas: e.querySelectorAll('.kz-dig-tecla').length,
      maos: e.querySelectorAll('.kz-dig-mao').length,
      rodadas: !!document.querySelector('.kz-ofi-rodadas'),
      dentroDaAula: !!e.closest('.kz-missao-na-aula'),
    }
  })
  registrar(onde, { app, ...dados })
  const tela = p.viewportSize()
  if (tela) {
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForTimeout(350)
    const compacto = await el
      .evaluate((e) => {
        const menu = document.querySelector('.kz-missao-momentos')
        const teclas = [...e.querySelectorAll('.kz-dig-fileira')].map(
          (f) =>
            new Set(
              [...f.children]
                .map((x) => x as HTMLElement)
                .filter((x) => x.offsetHeight)
                .map((x) => x.offsetTop),
            ).size,
        )
        return {
          excesso: Math.max(
            0,
            document.documentElement.scrollWidth - innerWidth,
            e.scrollWidth - e.clientWidth,
          ),
          menu: menu ? menu.scrollWidth - menu.clientWidth : 0,
          teclas,
        }
      })
      .catch(() => null)
    registrar('celular', { onde, app, compacto })
    await p.setViewportSize(tela)
    if (!compacto || compacto.excesso || compacto.menu > 0 || compacto.teclas.some((n) => n > 1))
      throw Error()
    if (
      dados.fora ||
      dados.lateral ||
      dados.quebradas ||
      !dados.fontes.includes('Nunito') ||
      !dados.cartoes
    )
      throw Error()
    if (app === 'digitacao' && (dados.teclas < 25 || dados.maos !== 2)) throw Error()
    if (onde === 'aula' && !dados.dentroDaAula) throw Error()
  }

  return dados.faixa
}
async function link(p: Page, s: string) {
  const a = p.locator(s).first()
  return (await a.count()) ? a.getAttribute('href') : null
}
async function abrirAulas(p: Page, app: App, equipe: boolean) {
  const status = await go(p, '/cursos/' + app + '-realizador')
  const rotas = await p
    .locator('a[href*="/aulas/"]')
    .evaluateAll((items) => [...new Set(items.map((x) => (x as HTMLAnchorElement).pathname))])
  registrar('curso Family', {
    app,
    status,
    equipe,
    total: rotas.length,
    tags: (await estado(p)).tags,
  })
  if (!rotas.length) throw Error()
  for (const [i, rota] of rotas.entries()) {
    if (!rota.startsWith('/cursos/' + app + '-realizador/aulas/')) throw Error()
    await go(p, rota)
    const board = p.locator(boards[app] + ':visible').first()
    for (let j = 0; j < 4; j++) {
      if (await board.isVisible()) break
      const proximo = p
        .getByRole('button', {
          name: /^(Faça você|Ir para a prática|Ver a prática|Praticar|Pular vídeo|Avançar|Próxima parte|Continuar|Começar a atividade|Ver atividade|Abrir atividade)/i,
        })
        .first()
      if (!(await proximo.isVisible()) || !(await proximo.isEnabled())) break
      await proximo.click()
      await p.waitForTimeout(1300)
    }
    const interna = await p.locator('.kz-missao-na-aula').count()
    registrar('abertura', {
      app,
      i,
      interna,
      video: await p.locator('video').count(),
      botoes: await p.locator('.sz-lesson-sections button').count(),
      tags: (await estado(p)).tags,
    })
    if ((await quadro(p, app, 'aula')) !== 'realizador') throw Error()
    if (equipe) break
  }
}
async function conferirAcervo(p: Page, crianca: string, tudo: boolean) {
  const status = await go(p, '/aprender/bibliotecas?crianca=' + crianca)
  const ver = p.getByRole('button', {
    name: /^(Procurar bibliotecas liberadas|Ver mais bibliotecas)$/,
  })
  const cards = p.locator('button.sz-card[aria-pressed]')
  const vazio = p.getByText(/Nenhuma biblioteca de atividades liberada para/)
  await ver.or(cards).or(vazio).first().waitFor({ timeout: 20000 })
  for (let i = 0; i < 18 && (await ver.isVisible()); i++) {
    await ver.click()
    await p.waitForTimeout(450)
    await p.waitForFunction(
      () =>
        !Array.from(document.querySelectorAll('button')).some(
          (x) =>
            x.disabled && /Procurar bibliotecas liberadas|Ver mais bibliotecas/.test(x.innerText),
        ),
      null,
      { timeout: 45000 },
    )
  }
  registrar('acervo Family', {
    status,
    total: await cards.count(),
    vazio: await vazio.isVisible(),
    alertas: await p.locator('main [role=alert]').count(),
  })
  if (!(await cards.count())) throw Error()
  const todas = p.getByRole('button', { name: 'Todas as atividades', exact: true })
  if (await todas.isVisible()) await todas.click()
  await p.waitForTimeout(800)
  const destinos = new Set<string>()
  for (let i = 0; i < 1; i++) {
    const card = cards.nth(i)
    if ((await card.getAttribute('aria-pressed')) !== 'true') await card.click()
    await p.waitForTimeout(550)
    const itens = p.locator('section[aria-labelledby="atividades-biblioteca"] tbody tr button')
    await itens
      .first()
      .waitFor({ timeout: 10000 })
      .catch(() => {})
    registrar('biblioteca Family', {
      i,
      n: await itens.count(),
      realizador: /realizador/i.test(await card.innerText()),
    })
    for (let j = 0; j < (await itens.count()); j++) {
      const item = itens.nth(j)
      if ((await item.getAttribute('aria-pressed')) !== 'true') await item.click()
      const abrir = p.getByRole('link', { name: 'Experimentar como adulto', exact: true }).first()
      await abrir.waitFor({ timeout: 4500 })
      const href = await abrir.getAttribute('href')
      if (!href) throw Error()
      const u = new URL(href, p.url())
      if (
        u.origin !== familia ||
        u.pathname !== '/aprender/bibliotecas/experimentar' ||
        u.searchParams.get('crianca') !== crianca
      )
        throw Error()
      destinos.add(u.href)
    }
  }
  registrar('links de atividades', { total: destinos.size, tudo })
  if (!destinos.size) throw Error()
  let falhas = 0
  for (const [n, href] of [...destinos].entries()) {
    try {
      await go(p, href)
      const alvo = p.locator('.kz-dig:visible,.kz-ofi:visible').first()
      await alvo.waitFor({ timeout: 11000 })
      const app = (await p.locator('.kz-dig:visible').count()) ? 'digitacao' : 'empreendedorismo'
      const faixa = await quadro(p, app, 'avulsa')
      if (!faixas.includes(faixa)) throw Error()
      if (app === 'digitacao') {
        const frase = await alvo.locator('.kz-dig-frase').first().getAttribute('aria-label')
        if (frase && /^[a-z]$/i.test(frase[0]!)) {
          await alvo.focus()
          await p.keyboard.type(frase[0]!)
          await alvo.locator('.kz-dig-letra[data-estado=feita]').first().waitFor({ timeout: 3000 })
        }
      } else {
        const opcao = alvo.locator('button[aria-pressed=false]:visible').first()
        if (await opcao.isVisible()) {
          await opcao.click()
          await alvo.locator('button[aria-pressed=true]').first().waitFor({ timeout: 3500 })
        }
      }
      registrar('demonstracao', { n, app, faixa })
    } catch {
      falhas++
      registrar('erro jogo', { n, tags: (await estado(p)).tags })
    }
    break
  }
  if (falhas) throw Error()
}
test('Family autenticado', async ({ browser }) => {
  const c = lerContas()
  if (c.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app' || c.kids !== kids)
    throw Error('staging obrigatório')
  const falhas: string[] = []
  for (const equipe of [false]) {
    const conta = equipe ? c.admin : c.familia
    if (!conta.email.endsWith('@teste.invalid')) throw Error('conta de teste obrigatória')
    const pessoa = await novaPessoa(browser, 'Family')
    const p = pessoa.page
    p.setDefaultTimeout(12000)
    let erros = 0
    p.on('pageerror', () => erros++)
    p.on('response', async (r) => {
      const path = new URL(r.url()).pathname
      if (
        r.status() >= 400 &&
        (path.includes('/bibliotecas') || path.includes('/courses') || path.includes('/lessons'))
      ) {
        const j = await r.json().catch(() => null)
        const msg = JSON.stringify(j ?? {}).toLowerCase()
        const code = j?.error?.code ?? j?.code
        registrar('resposta', {
          codigo: typeof code === 'string' && /^[A-Z_]{2,60}$/.test(code) ? code : null,
          sinais: [
            'sessão',
            'session',
            'mudou',
            'outro',
            'novamente',
            'acesso',
            'conflito',
            'atividade',
            'autoriz',
            'assinatura',
            'criança',
            'vínculo',
            'disponível',
            'revisão',
            'atual',
            'data',
            'bloque',
            'catálogo',
            'publicada',
            'já existe',
            'válid',
            'variante',
            'faixa',
            'idade',
            'original',
            'demo',
            'matrícula',
            'licença',
            'versão',
            'tentativa',
            'tente',
            'progresso',
          ].filter((s) => msg.includes(s)),
          cabecalho: Object.keys(r.request().headers()).filter((k) => k.startsWith('x-sz-')),
          meta: await p.locator('meta[name=sz-session]').count(),
          status: r.status(),
          demo: path.endsWith('demonstracoes'),
          metodo: r.request().method(),
          biblioteca: path.includes('bibliotecas'),
        })
      }
    })
    try {
      await entrarPeloLink(p, familia)
      if (new URL(p.url()).origin !== familia || local(p) !== '/login') throw Error()
      await p.locator('input[type=email]').fill(conta.email)
      await p.locator('input[type=password]').fill(conta.password)
      await p.getByRole('button', { name: 'Entrar', exact: true }).click()
      await p.waitForURL((u) => u.pathname === '/meu-computador', { timeout: 30000 })
      registrar('login Family', { equipe })
      await go(p, '/aprender')
      registrar('vitrine', {
        equipe,
        cursos: await p
          .locator('a[href*="digitacao-realizador"], a[href*="empreendedorismo-realizador"]')
          .count(),
      })
      for (const app of apps) {
        try {
          await abrirAulas(p, app, equipe)
        } catch {
          falhas.push('curso')
          registrar('falha curso', { app, equipe, tags: (await estado(p)).tags })
        }
      }
      const criancas = equipe ? [c.adminPerfil] : c.criancas.slice(0, 1)
      for (const [i, crianca] of criancas.entries()) {
        try {
          await conferirAcervo(p, crianca.profileId, !equipe && i === 0)
        } catch {
          falhas.push('biblioteca')
          registrar('falha biblioteca', { equipe, i, tags: (await estado(p)).tags })
        }
      }
    } catch {
      falhas.push('login')
      registrar('falha', { equipe, local: local(p) })
    } finally {
      await pessoa.contexto.close()
      registrar('fim', { equipe, erros })
      if (erros) falhas.push('js')
    }
  }
  registrar('pendentes', { n: falhas.length })
})
