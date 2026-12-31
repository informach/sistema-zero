import { test, type Page } from '@playwright/test'
import { lerContas, entrarNaBorda, codigoDeAcesso, novaPessoa, borda, registrar } from './staging'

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
  await p.waitForTimeout(550)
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
  if ((await cards.count()) !== 8) throw Error()
  const todas = p.getByRole('button', { name: 'Todas as atividades', exact: true })
  if (await todas.isVisible()) await todas.click()
  await p.waitForTimeout(800)
  const destinos = new Set<string>()
  for (let i = 0; i < (await cards.count()); i++) {
    const card = cards.nth(i)
    if ((await card.getAttribute('aria-pressed')) !== 'true') await card.click()
    await p.waitForTimeout(800)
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
test('Family autenticado', async ({ browser }) => {
  const c = lerContas()
  if (c.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app' || c.kids !== kids)
    throw Error('staging obrigatório')
  const falhas: string[] = []
  for (const equipe of [false, true]) {
    const conta = equipe ? c.admin : c.familia
    if (!conta.email.endsWith('@teste.invalid')) throw Error('conta de teste obrigatória')
    const pessoa = await novaPessoa(browser, 'Family')
    const p = pessoa.page
    p.setDefaultTimeout(12000)
    let erros = 0
    p.on('pageerror', () => erros++)
    const repetidas = new Set<string>()
    p.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname.endsWith('/demonstracoes')) {
        const corpo = r.postData()
        if (corpo) {
          if (repetidas.has(corpo)) registrar('mesma operação', { equipe })
          repetidas.add(corpo)
        }
      }
    })
    p.on('response', async (r) => {
      const path = new URL(r.url()).pathname
      if (
        r.status() >= 400 &&
        (path.includes('/bibliotecas') || path.includes('/courses') || path.includes('/lessons'))
      ) {
        const j = await r.json().catch(() => null)
        const code = j?.error?.code ?? j?.code
        registrar('resposta', {
          codigo: typeof code === 'string' && /^[A-Z_]{2,60}$/.test(code) ? code : null,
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
      const criancas = equipe ? [c.adminPerfil] : c.criancas.slice(0, 2)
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
  if (falhas.length) throw Error(falhas.join(', '))
})
