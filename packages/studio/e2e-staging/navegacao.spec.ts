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
async function aula(p: Page, app: App, faixa: string) {
  const status = await go(p, '/cursos/' + app + '-' + faixa)
  const aulas = await caminhos(p, 'a[href*="/aulas/"]')
  registrar('lista', { app, tipo: 'aulas', quantidade: aulas.length })
  if (!aulas.length) throw Error()
  let falhas = 0
  for (const [n, prox] of aulas.entries()) {
    try {
      await praticar(p, app, prox)
    } catch {
      falhas++
      registrar('erro', { app, tipo: 'aula', n, tags: (await estado(p)).tags })
    }
  }
  if (falhas) throw Error()
}
async function caminhos(p: Page, seletor: string) {
  const list = await p
    .locator(seletor)
    .evaluateAll((a) => a.map((el) => (el as HTMLAnchorElement).href))
  const unicos = new Map<string, string>()
  for (const href of list) {
    const u = new URL(href)
    if (u.origin === kids && !unicos.has(u.pathname)) unicos.set(u.pathname, href)
  }
  return [...unicos.values()]
}
async function praticar(p: Page, app: App, prox: string) {
  await go(p, prox)
  registrar('abriu aula', await estado(p))
  for (let i = 0; i < 3; i++) {
    if (await p.locator(boards[app] + ':visible').count()) break
    const next = p
      .getByRole('button', {
        name: /^(Faça você|Ir para a prática|Ver a prática|Praticar|Pular vídeo|Avançar|Próxima parte)/i,
      })
      .first()
    if (!(await next.isVisible()) || !(await next.isEnabled())) break
    await next.click()
    await p.waitForTimeout(1600)
  }
  await quadro(p, app, 'aula')
}
async function trilha(p: Page, app: App, permitida: boolean) {
  await go(p, '/trilhas')
  const a = p.locator('a[href*="/trilhas/"]').filter({ hasText: dicas[app] }).first()
  const target = (await a.count()) ? await a.getAttribute('href') : null
  registrar('trilha', { app, disponivel: !!target })
  if (!target) {
    registrar('trilhas', await estado(p))
    throw Error()
  }
  await go(p, target)
  const libs = await caminhos(p, 'a[href*="/biblioteca/"],a[href^="/bibliotecas/"]')
  registrar('lista', { tipo: 'bibliotecas', app, quantidade: libs.length })
  if (!libs.length) throw Error()
  let falhas = 0
  for (const [n, lib] of libs.entries()) {
    try {
      await go(p, lib)
      const sel = 'a[href*="/bibliotecas/atividade/"]'
      await p
        .locator(sel)
        .first()
        .waitFor({ state: 'attached', timeout: 9000 })
        .catch(() => {})
      if (local(p) === '/bibliotecas' && new URL(p.url()).pathname.includes('/atividade/')) {
        await abrirJogo(p, app, 'pela trilha')
        const u = new URL(p.url())
        if (u.searchParams.has('biblioteca')) {
          u.searchParams.forEach((_, k) => {
            if (k !== 'biblioteca' && k !== 'revisao') u.searchParams.delete(k)
          })
          await go(p, u.href)
          await abrirJogo(p, app, 'avulsa')
        }
        continue
      }
      const jogos = await caminhos(p, sel)
      registrar('lista', { tipo: 'atividades', app, n, quantidade: jogos.length })
      if (!jogos.length) throw Error()
      for (const [k, href] of jogos.entries()) {
        try {
          await go(p, href)
          await abrirJogo(p, app, 'pela trilha')
        } catch {
          falhas++
          registrar('erro', { app, tipo: 'atividade', n, k, tags: (await estado(p)).tags })
        }
      }
      const id = new URL(jogos[0]).searchParams.get('biblioteca')
      if (!id || !/^[0-9a-f-]{36}$/i.test(id)) throw Error()
      await go(p, '/bibliotecas/' + id)
      await p.locator(sel).first().waitFor({ state: 'attached', timeout: 10000 })
      const avulsas = await caminhos(p, sel)
      registrar('lista', { tipo: 'avulsas', app, n, quantidade: avulsas.length })
      for (const [k, href] of avulsas.entries()) {
        try {
          await go(p, href)
          await abrirJogo(p, app, 'avulsa')
        } catch {
          falhas++
          registrar('erro', { app, tipo: 'avulsa', n, k, tags: (await estado(p)).tags })
        }
      }
    } catch {
      falhas++
      registrar('erro', { app, tipo: 'mapa', n, tags: (await estado(p)).tags })
    }
  }
  if (falhas) throw Error()
}
async function abrirJogo(p: Page, app: App, nome: string) {
  const comecar = p
    .getByRole('button', { name: /^(Começar|Continuar de onde parei|Continuar)$/ })
    .first()
  if (await comecar.isVisible()) await comecar.click()
  const retry = p.getByRole('button', { name: /Tentar de novo/i }).first()
  if (await retry.isVisible()) {
    registrar('repeticao', { app, nome })
    await retry.click()
    await p.waitForTimeout(1800)
    if (await comecar.isVisible()) await comecar.click()
  }
  await quadro(p, app, nome)
}
test('navegação nas duas plataformas', async ({ browser }) => {
  const c = lerContas()
  if (
    c.kids !== kids ||
    c.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app' ||
    !c.familia.email.endsWith('@teste.invalid')
  )
    throw Error('Ambiente de teste não confirmado')
  const problemas: string[] = []

  for (const perfil of ['Prévia infantil']) {
    const family = perfil === 'Family' || perfil === 'Prévia adulta'
    const equipe = perfil.startsWith('Prévia')
    const conta = equipe ? c.admin : c.familia
    if (!conta.email.endsWith('@teste.invalid')) throw Error('Precisa de conta de teste')
    registrar('perfil', { perfil })
    const sistema = family ? 'Family' : 'Kids'
    const pessoa = await novaPessoa(browser, sistema)
    const p = pessoa.page
    p.setDefaultTimeout(15000)
    p.setDefaultNavigationTimeout(60000)
    let erros = 0
    p.on('pageerror', () => erros++)
    p.on('response', (r) => {
      const path = new URL(r.url()).pathname
      if (r.status() >= 400 && path.includes('/bibliotecas/'))
        registrar('rede', {
          status: r.status(),
          pasta: path.includes('acervo'),
          tentativas: path.includes('tentativas'),
          metodo: r.request().method(),
        })
    })
    let etapa = 'login'
    async function conferir(nome: string, app: App, fn: () => Promise<unknown>) {
      etapa = nome
      try {
        await fn()
      } catch {
        problemas.push(sistema + '/' + app + '/' + nome)
        const t = await p
          .locator('body')
          .innerText()
          .catch(() => '')
        registrar('nao verificado', {
          ...(await estado(p)),
          sistema,
          app,
          nome,
          login: new URL(p.url()).pathname.startsWith('/login'),
          linksCurso: await p.locator('a[href*="/cursos/"]').count(),
          linksTrilha: await p.locator('a[href*="/trilhas/"]').count(),
          faca: /Faça você/i.test(t),
          acesso:
            /não tem acesso|sem acesso|pedir acesso|solicitar acesso|ainda fechada|liberar o acesso|não está liberado/i.test(
              t,
            ),
          previa: /prévia|ver o conteúdo/i.test(t),
          erro: /não deu para|algo deu errado|tente de novo/i.test(t),
          video: await p.locator('video').count(),
          jogo: await p.locator('.kz-dig,.kz-ofi').count(),
        })
      }
    }
    try {
      if (!family) {
        const token = await entrarNaBorda(c, conta, perfil)
        const codigo = await codigoDeAcesso(
          c,
          token,
          equipe ? c.adminPerfil : c.criancas[perfil === 'Kids A' ? 0 : 1]!,
          sistema,
        )
        await entrarPeloLink(p, kids)
        if (new URL(p.url()).origin !== kids || local(p) !== '/login') throw Error()
        registrar('origem', {
          sistema,
          next: new URL(p.url()).searchParams.get('next') === '/meu-computador',
        })
        await p.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
        await p.getByRole('button', { name: 'Entrar', exact: true }).click()
      } else {
        await entrarPeloLink(p, familia)
        if (new URL(p.url()).origin !== familia || local(p) !== '/login') throw Error()
        registrar('origem', {
          sistema,
          next: new URL(p.url()).searchParams.get('next') === '/meu-computador',
        })
        await p.locator('input[type=email]').fill(conta.email)
        await p.locator('input[type=password]').fill(conta.password)
        await p.getByRole('button', { name: 'Entrar', exact: true }).click()
      }
      await p
        .waitForURL((u) => u.pathname === '/meu-computador', { timeout: 30000 })
        .catch(() => {})
      const voltou = local(p) === '/meu-computador'
      registrar('redirecionamento', { sistema, voltou, local: local(p) })
      if (!voltou) throw Error()
      for (const app of apps) {
        await conferir('trilha', app, () => trilha(p, app, true))
        await conferir('aula', app, () => aula(p, app, 'arquiteto'))
      }
      if (erros) problemas.push(perfil + '/javascript')
    } catch {
      registrar('falha', { sistema, etapa, ...(await estado(p)) })
      problemas.push(sistema + '/' + etapa)
    } finally {
      registrar('fim', { sistema, erros })
      await pessoa.contexto.close()
    }
  }
  if (problemas.length) throw Error(problemas.join(', '))
})
