import { test, type Page, type Request as Pedido } from '@playwright/test'
import { lerContas, novaPessoa, registrar } from './staging'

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
  if (u.origin !== familia || u.origin !== new URL(p.url()).origin) throw Error()
  const response = await p.goto(u.href, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(1150)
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
  const esperada = 'realizador'
  const el = p.locator(boards[app] + ':not([inert] *):not([data-demonstracao] *):visible').first()
  await el.waitFor({ timeout: 9500 })
  await p.evaluate(() => document.fonts.ready)
  const dados = await el.evaluate((e) => {
    const r = e.getBoundingClientRect()
    const f = e.getAttribute('data-faixa')
    const cards = [...e.querySelectorAll<HTMLElement>('.kz-carta')].filter((x) => x.offsetWidth)
    const valor = (x: Element) => {
      const css = getComputedStyle(x)
      return [
        css.fontFamily.split(',')[0].slice(0, 26),
        css.fontSize,
        css.borderTopLeftRadius,
        css.fontWeight,
        css.backgroundColor,
      ].join('/')
    }
    const estilos = [...new Set(cards.map(valor))].slice(0, 5)
    const regua = getComputedStyle(e).getPropertyValue('--fx-raio-carta')
    const texto = getComputedStyle(e).getPropertyValue('--fx-texto')
    const band = e.closest('[data-band]')?.getAttribute('data-band') === f
    return {
      faixa: f && /^[a-z]{5,14}$/.test(f) ? f : '?',
      vinhetas: Array.from(e.querySelectorAll<SVGElement>('.kz-ofi-vinheta'))
        .filter((t) => t.getBoundingClientRect().width > 1)
        .map((t) => t.getAttribute('data-tema'))
        .filter(
          (t) =>
            t && ['catalogo', 'cadernos', 'copos', 'identidade', 'campanha', 'fotos'].includes(t),
        ),
      estilos,
      regua,
      texto,
      band,
      largura: r.width,
      altura: r.height,
      fora: Math.round(Math.max(0, -r.x, r.right - innerWidth)),
      lateral: Math.max(0, e.scrollWidth - e.clientWidth),
      inicial: !!e.querySelector('.kz-dig-inicio .kz-dig-modelo'),
      vogais: [...e.querySelectorAll('button[data-tecla]')]
        .map((x) => x.getAttribute('data-tecla'))
        .filter((v) => v && /^[aeiou123]$/.test(v))
        .join(''),
      cartoes: e.querySelectorAll('.kz-carta').length,
      ilustracoes: [
        ...e.querySelectorAll('.kz-ofi-vinheta,.kz-ofi-ilustracao,.kz-ofi-feira,.kz-ofi-grafico'),
      ]
        .filter((n) => n.getBoundingClientRect().width > 0 && n.getBoundingClientRect().height > 0)
        .map((n) => n.getAttribute('class')),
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
  registrar(onde, { app, esperada, ...dados, tela: p.viewportSize()?.width })
  const tela = p.viewportSize()
  if (tela) {
    let problema = false
    for (const largura of [390, 320]) {
      await p.setViewportSize({ width: largura, height: 844 })
      await p.waitForTimeout(400)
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
          const min = Math.min(
            1000,
            ...[...e.querySelectorAll<HTMLElement>('.kz-dig-tecla')]
              .filter((t) => t.offsetWidth)
              .map((t) => t.getBoundingClientRect().width),
          )
          const pv = e.closest('.kz-programa__dentro')
          return {
            min,
            fora: Math.round(
              Math.max(
                0,
                -e.getBoundingClientRect().left,
                e.getBoundingClientRect().right - innerWidth,
              ),
            ),
            quebradas: [...e.querySelectorAll('img')].filter((i) => i.complete && !i.naturalWidth)
              .length,
            ilustracoes: [
              ...e.querySelectorAll(
                '.kz-ofi-vinheta,.kz-ofi-ilustracao,.kz-ofi-feira,.kz-ofi-grafico',
              ),
            ]
              .filter(
                (n) => n.getBoundingClientRect().width > 0 && n.getBoundingClientRect().height > 0,
              )
              .map((n) => n.getAttribute('class')),
            larguraApp: e.getBoundingClientRect().width,
            escala: e.getBoundingClientRect().width / e.offsetWidth,
            botoes: e.querySelectorAll('button.kz-dig-tecla:enabled').length,
            previa: !!e.closest('.kz-telinha'),
            palco: !!e.closest('.kz-jogo'),
            corte: pv ? Math.max(0, pv.scrollWidth - pv.clientWidth) : 0,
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
      registrar('celular', { onde, app, esperada, largura, compacto })
      if (
        !compacto ||
        compacto.excesso ||
        compacto.fora ||
        compacto.quebradas ||
        compacto.previa ||
        compacto.corte ||
        compacto.min < 24 ||
        compacto.menu > 0 ||
        compacto.teclas.some((n) => n > 1)
      ) {
        problema = true
      }
    }
    await p.setViewportSize(tela)
    if (problema) throw Error()
    if (
      app === 'empreendedorismo' &&
      onde === 'computador' &&
      ['arquiteto', 'visionario', 'realizador'].includes(dados.faixa) &&
      !dados.vinhetas.length
    )
      throw Error()
    if (!dados.artes || !dados.regua || !dados.texto) throw Error('identidade')
    if (!dados.band || !dados.estilos.every((v) => v.startsWith('Nunito/'))) throw Error()
    if (
      dados.fora ||
      dados.lateral ||
      dados.quebradas ||
      !dados.fontes.includes('Nunito') ||
      (!dados.cartoes &&
        !(
          dados.faixa === 'faisca' &&
          app === 'digitacao' &&
          dados.inicial &&
          ['aeiou', '123'].includes(dados.vogais)
        ))
    )
      throw Error()
    if (
      app === 'digitacao' &&
      (dados.teclas < (dados.faixa === 'faisca' ? 3 : 25) || dados.maos !== 2)
    )
      throw Error()
    if (onde === 'aula' && !dados.dentroDaAula) throw Error()
  }

  if (dados.faixa !== esperada) throw Error('faixa incorreta')

  return dados.faixa
}
async function umaAula(p: Page, app: App, prox: string) {
  if (!prox) throw Error()
  await go(p, prox)
  await p
    .locator(boards[app] + ':visible, .kz-missao-na-aula, .sz-lesson-block')
    .first()
    .waitFor({ timeout: 4500 })
    .catch(() => {})
  for (let i = 0; i < 3; i++) {
    if (await p.locator(boards[app] + ':visible').count()) break
    const next = p
      .getByRole('button', {
        name: /^(Faça você|Ir para a prática|Ver a prática|Praticar|Pular vídeo|Avançar|Próxima parte)/i,
      })
      .first()
    if (!(await next.isVisible()) || !(await next.isEnabled())) break
    await next.click()
    await p.waitForTimeout(1150)
  }
  await quadro(p, app, 'aula')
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
  const autorais = cards.filter({ hasText: /digita[cç][aã]o|oficina de ideias|empreendedorismo/i })
  registrar('bibliotecas do tema', { quantidade: await autorais.count() })
  if ((await autorais.count()) !== 8 && (await cards.count()) !== 8) throw Error()
  const todas = p.getByRole('button', { name: 'Todas as atividades', exact: true })
  if (await todas.isVisible()) await todas.click()
  await p.waitForTimeout(800)
  const destinos = new Set<string>()
  for (let i = 0; i < 8; i++) {
    const card = ((await autorais.count()) === 8 ? autorais : cards).nth(i)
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
      // Esperar também o texto do guia do responsável de cada atividade.
      await p
        .locator('section[aria-labelledby="guia-da-ficha"]')
        .getByText(/O guia ajuda a acompanhar/)
        .waitFor({ timeout: 12000 })
      registrar('guia', { i, j })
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
  if (destinos.size !== 20) throw Error()
  let falhas = 0
  for (const [n, href] of [...destinos].entries()) {
    try {
      await go(p, href)
      const alvo = p.locator('.kz-dig:visible,.kz-ofi:visible').first()
      await alvo.waitFor({ timeout: 11000 })
      const app = (await p.locator('.kz-dig:visible').count()) ? 'digitacao' : 'empreendedorismo'
      const faixa = await quadro(p, app, 'avulsa')
      if (faixa !== 'realizador') throw Error()
      let acao = false
      if (app === 'digitacao') {
        const frase = await alvo.locator('.kz-dig-frase').first().getAttribute('aria-label')
        if (frase && /^[a-z0-9]$/i.test(frase[0]!)) {
          await alvo.focus()
          await p.keyboard.type(frase[0]!)
          await alvo.locator('.kz-dig-letra[data-estado=feita]').first().waitFor({ timeout: 3000 })
          acao = true
        }
      } else {
        const opcao = alvo.locator('button[aria-pressed=false]:visible').first()
        if (await opcao.isVisible()) {
          await opcao.click()
          await alvo.locator('button[aria-pressed=true]').first().waitFor({ timeout: 3500 })
          acao = true
        } else {
          const b = alvo.locator('button.kz-escolha:enabled,button.kz-quadrado:enabled').first()
          if (await b.isVisible()) {
            const before = await alvo.innerText()
            await b.click()
            await p.waitForTimeout(300)
            acao = (await alvo.innerText()) !== before
          }
        }
      }
      registrar('demonstracao', { n, app, faixa, acao })
    } catch {
      falhas++
      if (falhas === 3) throw Error()
      registrar('erro jogo', { n, tags: (await estado(p)).tags })
    }
  }
  if (falhas) throw Error()
}

async function catalogo(p: Page) {
  const status = await go(p, '/aprender')
  const busca = p.locator('#buscar-curso')
  await busca.waitFor()
  const ler = async () =>
    p
      .locator('p[aria-live=polite]')
      .filter({ hasText: /\d+ de \d+ cursos?/ })
      .first()
      .innerText({ timeout: 3000 })
      .catch(() => '')
  const cursos = () =>
    p.locator('main a[href*="/cursos/"]').evaluateAll(
      (l) =>
        [
          ...new Set(
            l
              .map((x) => new URL((x as HTMLAnchorElement).href).pathname)
              .map((s) => s.match(/^\/cursos\/[^/]+/)?.[0])
              .filter(Boolean),
          ),
        ] as string[],
    )
  const resumo = (await ler()).match(/\d+/g)
  const todos = await cursos()
  const trilhas = await p.locator('a[href*="/aprender/trilhas/"]').count()
  registrar('catalogo', {
    status,
    resumo,
    links: todos.length,
    trilhas,
    alertas: await p.locator('main [role=alert]').count(),
  })
  if (!resumo || status !== 200) throw Error()
  const alvos = new Map<string, App>()
  for (const [q, app] of [
    ['Digitação', 'digitacao'],
    ['Oficina de Ideias', 'empreendedorismo'],
    ['Empreendedorismo', 'empreendedorismo'],
  ] as const) {
    await busca.fill(q)
    await p.waitForTimeout(650)
    const amostra = await cursos()
    const linhas = (await ler()).match(/\d+/g)
    const exatos = amostra.filter((x) => /digitacao|oficina-de-ideias|empreendedorismo/i.test(x))
    registrar('busca', {
      q,
      linhas,
      exatos: exatos.length,
      infantil: exatos.some((x) => x.endsWith('-realizador')),
    })
    for (const x of exatos) alvos.set(x, app)
  }
  await busca.fill('')
  for (const x of todos)
    if (/digitacao|oficina-de-ideias|empreendedorismo/i.test(x))
      alvos.set(x, x.includes('digitacao') ? 'digitacao' : 'empreendedorismo')
  const abertos = new Set<string>()
  const consultadas = new Set<string>()
  for (const path of [...new Set([...alvos.keys(), ...todos])].slice(0, 65)) {
    const app = alvos.get(path)
    if (path.endsWith('-realizador') && app) {
      registrar('curso infantil no catalogo', { app })
      continue
    }
    const resp = await go(p, path)
    const modulos = p.locator('main button[aria-expanded="false"]').filter({ hasText: /Módulo/i })
    for (let i = 0; i < 18 && (await modulos.first().isVisible()); i++)
      await modulos.first().click()
    const matches = await p.locator('main a[href*="/aulas/"]').evaluateAll((as) =>
      as.map((a) => ({
        url: new URL((a as HTMLAnchorElement).href).pathname,
        tip: /digita[cç][aã]o|teclado/i.test(a.textContent ?? '')
          ? 'digitacao'
          : /oficina de ideias|empreendedorismo/i.test(a.textContent ?? '')
            ? 'empreendedorismo'
            : '',
      })),
    )
    registrar('curso do catalogo', {
      status: resp,
      total: matches.length,
      associado: !!app,
      dosApps: matches.filter((x) => x.tip).length,
    })
    for (const item of matches) {
      const tema = app || (item.tip as App)
      if (consultadas.has(item.url) || !item.url.startsWith(path + '/aulas/')) continue
      consultadas.add(item.url)
      if (tema) {
        abertos.add(item.url)
        await umaAula(p, tema, item.url)
        continue
      }
      // Consultar só aulas que o Family ofereceu na tela. Sem concluir etapas.
      const rede = p
        .waitForResponse(
          (r) =>
            new URL(r.url()).origin === familia &&
            new URL(r.url()).pathname.includes('/lessons/') &&
            r.request().method() === 'GET',
          { timeout: 8500 },
        )
        .catch(() => null)
      const status = await go(p, item.url)
      const r = await rede
      const doc = await r?.json().catch(() => null)
      const atividades = JSON.stringify(
        (doc?.blocks ?? []).filter((x: any) => x.kind === 'interactive'),
      )
      const alvo = await p.locator('.kz-ofi:visible,.kz-dig:visible').count()
      const conteudo = /digitacao|oficina.de.ideias|empreendedorismo|rl\.oficina/i.test(atividades)
      registrar('aula adulta aberta', {
        status,
        leitura: r?.status(),
        blocos: doc?.blocks?.length,
        alvo,
        conteudo,
        player: await p.locator('.sz-lesson-sections').count(),
      })
      if (alvo || conteudo) {
        abertos.add(item.url)
        await umaAula(p, /digitacao/i.test(atividades) ? 'digitacao' : 'empreendedorismo', item.url)
      }
    }
  }
  registrar('aulas da conta', { cursosDosApps: alvos.size, aulasDosApps: abertos.size })
}
test('Family em staging com a conta fictícia comum', async ({ browser }) => {
  const c = lerContas()
  const conta = c.familia
  if (
    c.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app' ||
    c.kids !== kids ||
    !conta.email.endsWith('@teste.invalid') ||
    conta.userId === c.admin.userId ||
    c.criancas.length < 2
  )
    throw Error('Ambiente')
  const pessoa = await novaPessoa(browser, 'Family')
  const p = pessoa.page
  const falhas: string[] = []
  const trafego: Record<string, number> = {}
  const ativos = new Set<Pedido>()
  const onde = (r: Pedido) => {
    const u = new URL(r.url())
    if (u.origin !== familia) return ''
    return u.pathname.includes('/demonstracoes')
      ? 'demo'
      : u.pathname.includes('/bibliotecas')
        ? 'biblioteca'
        : u.pathname.includes('/meu-computador')
          ? 'computador'
          : u.pathname.includes('/courses') || u.pathname.includes('/cursos')
            ? 'curso'
            : u.pathname.startsWith('/api/')
              ? 'api'
              : 'pagina'
  }
  const contar = (key: string) => {
    trafego[key] = (trafego[key] ?? 0) + 1
  }
  p.on('pageerror', () => falhas.push('js'))
  p.on('request', (r) => {
    if (!onde(r)) return
    if (
      r.method() === 'GET' &&
      r.resourceType() === 'fetch' &&
      [...ativos].some((k) => k.url() === r.url() && k.method() === 'GET')
    )
      contar('simultanea-' + onde(r))
    ativos.add(r)
  })
  p.on('requestfinished', (r) => ativos.delete(r))
  p.on('requestfailed', (r) => {
    ativos.delete(r)
    if (!onde(r)) return
    contar('interrompida-' + r.method() + '-' + onde(r))
    registrar('interrupcao', {
      onde: onde(r),
      metodo: r.method(),
      classe: r.resourceType(),
      cancelada: r.failure()?.errorText === 'net::ERR_ABORTED',
    })
  })
  p.on('response', (r) => {
    const req = r.request()
    if (!onde(req)) return
    if (req.resourceType() === 'fetch' || req.isNavigationRequest())
      contar(onde(req) + '-' + req.method() + '-' + r.status())
    if (r.status() >= 400) {
      registrar('resposta', { via: onde(req), status: r.status(), metodo: req.method() })
      falhas.push('http')
    }
  })
  await p.addInitScript(() => {
    if (window !== window.top) return
    window.addEventListener('pagehide', () => {
      const a = JSON.parse(sessionStorage.getItem('qa-trocas') ?? '[]')
      a.push(Date.now())
      sessionStorage.setItem('qa-trocas', JSON.stringify(a))
    })
  })
  p.setDefaultTimeout(15000)
  p.setDefaultNavigationTimeout(55000)
  await p.setViewportSize({ width: 1366, height: 900 })
  async function etapa(nome: string, fn: () => Promise<void>) {
    try {
      await fn()
    } catch (e) {
      falhas.push(nome)
      registrar('falha', {
        nome,
        linha: String((e as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1],
        ...(await estado(p)),
      })
      await p.setViewportSize({ width: 1366, height: 900 })
    }
  }
  try {
    await entrarPeloLink(p, familia)
    if (new URL(p.url()).origin !== familia || local(p) !== '/login') throw Error()
    await p.locator('input[type=email]').fill(conta.email)
    await p.locator('input[type=password]').fill(conta.password)
    await p.getByRole('button', { name: 'Entrar', exact: true }).click()
    await p.waitForURL((u) => u.origin === familia && u.pathname === '/meu-computador', {
      timeout: 32000,
    })
    registrar('login Family', { ok: true })
    for (const app of apps)
      await etapa('computador ' + app, async () => {
        // O login já abriu o Meu Computador. Uma nova navegação aqui interrompe a leitura inicial.
        if (app !== apps[0]) await go(p, '/meu-computador')
        await p
          .locator('button')
          .filter({ hasText: app === 'digitacao' ? 'Digitação' : 'Oficina de Ideias' })
          .first()
          .click()
        await quadro(p, app, 'computador')
        if (app === 'digitacao') {
          await p.getByText('Livre', { exact: true }).first().click()
          await p.locator('.kz-pc-projeto .kz-dig:visible').first().waitFor()
          await quadro(p, app, 'livre')
        }
      })
    await etapa('aulas', () => catalogo(p))
    for (const [i, crianca] of c.criancas.slice(0, 2).entries())
      await etapa('bibliotecas ' + i, () => conferirAcervo(p, crianca.profileId, true))
    await etapa('experimentos', async () => {
      const status = await go(p, '/criar')
      const links = await p
        .locator('a[aria-label^="Abrir o experimento"]')
        .evaluateAll((l) => l.map((a) => (a as HTMLAnchorElement).href))
      registrar('meus experimentos', { status, total: links.length })
      for (const link of links) {
        const u = new URL(link)
        if (
          u.origin !== familia ||
          u.pathname !== '/aprender/bibliotecas/experimentar' ||
          !c.criancas.some((x) => x.profileId === u.searchParams.get('crianca'))
        )
          throw Error()
        await go(p, link)
        const app = p.locator('.kz-dig:visible,.kz-ofi:visible').first()
        await app.waitFor()
        await quadro(
          p,
          (await p.locator('.kz-dig:visible').count()) ? 'digitacao' : 'empreendedorismo',
          'retomada',
        )
      }
    })
    await p.waitForTimeout(1800)
    registrar('saidas', {
      trocas: await p.evaluate(() => JSON.parse(sessionStorage.getItem('qa-trocas') ?? '[]')),
    })
  } finally {
    registrar('fim', { trafego, falhas })
    await pessoa.contexto.close()
  }
  if (falhas.length) throw Error(falhas.join(','))
})
