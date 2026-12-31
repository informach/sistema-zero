import { test, type Page } from '@playwright/test'
import {
  lerContas,
  entrarNaBorda,
  codigoDeAcesso,
  novaPessoa,
  entrarNoKids,
  registrar,
} from './staging'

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
  }

  return dados.faixa
}
async function link(p: Page, s: string) {
  const a = p.locator(s).first()
  return (await a.count()) ? a.getAttribute('href') : null
}
async function aula(p: Page, app: App, faixa: string) {
  const status = await go(p, '/cursos/' + app + '-' + faixa)
  const prox = await link(p, 'a[href*="/aulas/"]')
  registrar('curso', { app, status, temAula: !!prox, ...(await estado(p)) })
  if (!prox) throw Error()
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
async function trilha(p: Page, app: App, family: boolean) {
  await go(p, family ? '/aprender' : '/trilhas')
  const a = p.locator('a[href*="/trilhas/"]').filter({ hasText: dicas[app] }).first()
  const target = (await a.count()) ? await a.getAttribute('href') : null
  registrar('trilha', { app, disponivel: !!target })
  if (!target) {
    registrar('trilhas', await estado(p))
    return
  }
  await go(p, target)
  const lib = await link(p, 'a[href*="/biblioteca/"],a[href^="/bibliotecas/"]')
  registrar('etapas', {
    app,
    biblioteca: !!lib,
    cursos: await p.locator('a[href^="/cursos/"]').count(),
  })
  if (!lib) {
    registrar('sem biblioteca', await estado(p))
    return
  }
  const status = await go(p, lib)
  registrar('biblioteca da trilha', {
    status,
    app,
    etapa: lib.startsWith('/trilhas/'),
    direta: lib.startsWith('/bibliotecas/'),
    idNaRota: lib.split('?')[0].split('/').length === 5,
  })
  await p
    .locator('a[href*="/atividade/"]')
    .first()
    .waitFor({ state: 'attached', timeout: 8000 })
    .catch(() => {})
  registrar('etapa aberta', {
    ...(await estado(p)),
    quadros: p.frames().length,
    atividade: new URL(p.url()).pathname.startsWith('/bibliotecas/atividade/'),
    lista: await p.locator('a[href*="/bibliotecas/"]').count(),
  })
  let item = await link(p, 'a[href*="/bibliotecas/atividade/"]')
  if (!item && lib.startsWith('/trilhas/')) {
    const ultimo = lib.split('?')[0].split('/').pop()!
    if (/^[0-9a-f-]{36}$/i.test(ultimo)) {
      const code = await go(p, '/bibliotecas/' + ultimo)
      await p.waitForTimeout(2500)
      item = await link(p, 'a[href*="/bibliotecas/atividade/"]')
      registrar('mapa sem trilha', { app, code, item: !!item, ...(await estado(p)) })
    }
  }

  registrar('mapa', {
    app,
    jogos: await p.locator('a[href*="/atividade/"]').count(),
  })
  if (!item) {
    if (new URL(p.url()).pathname.startsWith('/bibliotecas/atividade/')) {
      await abrirJogo(p, app, 'pela trilha')
      return
    }
    throw Error()
  }
  const u = new URL(item, p.url())
  const id = u.searchParams.get('biblioteca')
  await go(p, u.href)
  await abrirJogo(p, app, 'pela trilha')
  if (!family && id && /^[0-9a-f-]{36}$/i.test(id)) {
    await go(p, '/bibliotecas/' + id)
    const jogos = p.locator('a[href*="/bibliotecas/atividade/"]')
    await jogos.first().waitFor({ state: 'attached', timeout: 10000 })
    registrar('biblioteca avulsa', { app, jogos: await jogos.count() })
    const alt = await jogos.last().getAttribute('href')
    if (!alt) throw Error()
    await go(p, alt)
    await abrirJogo(p, app, 'avulsa')
  }
}
async function abrirJogo(p: Page, app: App, nome: string) {
  const comecar = p
    .getByRole('button', { name: /^(Começar|Continuar de onde parei|Continuar)$/ })
    .first()
  if (await comecar.isVisible()) await comecar.click()
  await quadro(p, app, nome)
}
async function demo(p: Page, app: App, faixa: string) {
  await go(p, '/aprender/bibliotecas')
  registrar('catalogo', {
    ...(await estado(p)),
    itens: await p.locator('tbody tr button').count(),
    area: await p.getByText(dicas[app]).count(),
  })
  const libs = p.locator('button.sz-card[aria-pressed]')
  const todas = p.getByText('Todas as atividades', { exact: true }).first()
  if (await todas.isVisible()) await todas.click()
  await libs.first().waitFor({ timeout: 9000 })
  const op = libs.filter({ hasText: dicas[app] }).filter({ hasText: /Básico/i })
  for (let n = 0; n < 20 && !(await op.count()); n++) {
    const next = p.getByRole('button', { name: 'Ver mais bibliotecas' })
    if (!(await next.isVisible())) break
    await next.click()
    await p.waitForTimeout(900)
  }
  registrar('bibliotecas', {
    app,
    total: await libs.count(),
    opcoes: await op.count(),
  })
  if (!(await op.count())) throw Error()
  const match = op.filter({
    hasText: new RegExp(faixa.replace('a', '[aá]').replace('i', '[ií]'), 'i'),
  })
  await ((await match.count()) ? match : op).first().click()
  await p.waitForTimeout(2000)
  const item = p.locator('tbody tr button').first()
  await item.waitFor({ timeout: 8500 }).catch(() => {})
  if (!(await item.count())) {
    registrar('sem itens', await estado(p))
    throw Error()
  }
  await item.click()
  const experimentar = p
    .getByRole('link', { name: 'Experimentar como adulto', exact: true })
    .first()
  await experimentar.waitFor({ timeout: 5000 })
  const destino = await experimentar.getAttribute('href')
  if (destino) await go(p, destino)
  await quadro(p, app, 'demonstracao')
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
  let infantil = ''
  for (const perfil of ['Prévia adulta', 'Family', 'Kids A']) {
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
    p.on('response', (r) => {
      const path = new URL(r.url()).pathname
      if (path.startsWith('/api/') && path.includes('biblioteca')) {
        const child = path.startsWith('/api/familia/children/')
        registrar('rede da biblioteca', {
          status: r.status(),
          child,
          filtro: new URL(r.url()).searchParams.has('libraryId'),
        })
      }
    })
    let erros = 0
    p.on('pageerror', () => erros++)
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
        await p.goto(kids + '/login?next=%2Festudio')
        await p.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
        await p.getByRole('button', { name: 'Entrar', exact: true }).click()
        await p
          .waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 18000 })
          .catch(() => {})
        registrar('chegou', await estado(p))
        if (local(p) === '/login') throw Error()
      } else {
        await p.goto(familia + '/login', { waitUntil: 'domcontentloaded' })
        if (new URL(p.url()).origin !== familia) throw Error()
        const status = await p.evaluate(
          async (data) =>
            (
              await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify(data),
                redirect: 'error',
              })
            ).status,
          { email: conta.email, password: conta.password },
        )
        registrar('login Family', { status })
        if (status !== 200) throw Error()
      }
      await go(p, '/meu-computador')
      if (family && new URL(p.url()).origin === familia && local(p) === '/boas-vindas') {
        const nome = p.locator('input[autocomplete=given-name]')
        const sobrenome = p.locator('input[autocomplete=family-name]')
        const apelido = p.locator('input[autocomplete=nickname]')
        await apelido.waitFor()
        if (
          !(await apelido.inputValue()).trim() &&
          !(await p.getByText(/apelido anterior foi removido/i).count())
        ) {
          if (!(await nome.inputValue()).trim()) await nome.fill('Teste')
          if (!(await sobrenome.inputValue()).trim()) await sobrenome.fill('Oficina')
          await apelido.fill(equipe ? 'OficinaPrevia27' : 'OficinaTeste27')
          const enviar = p.locator('form').filter({ has: apelido }).locator('button[type=submit]')
          const retorno = p
            .waitForResponse(
              (r) =>
                r.url() === familia + '/api/familia/boas-vindas' && r.request().method() === 'POST',
              { timeout: 10000 },
            )
            .catch(() => null)
          await enviar.click()
          const resposta = await retorno
          registrar('boas-vindas', { status: resposta?.status() })
          if (resposta?.ok())
            await p
              .waitForURL((u) => u.pathname !== '/boas-vindas', { timeout: 12000 })
              .catch(() => {})
          await go(p, '/meu-computador')
        }
      }
      registrar('PC', await estado(p))
      if (local(p) !== '/meu-computador') throw Error()
      let faixa = family ? 'realizador' : ''
      for (const app of apps) {
        await conferir('Meu Computador', app, async () => {
          await go(p, '/meu-computador')
          const sha = await p.locator('html').getAttribute('data-dpl-id')
          registrar('deploy', {
            sistema,
            versao: sha && /^[a-f0-9]{40}$/.test(sha) ? sha.slice(0, 10) : '?',
          })
          await p
            .locator('button')
            .filter({
              hasText: app === 'digitacao' ? 'Digitação' : 'Oficina de Ideias',
            })
            .first()
            .click()
          const f = await quadro(p, app, 'computador')
          if (!faixas.includes(f) || (family && f !== 'realizador')) throw Error()
          faixa = f
          if (!family) infantil = f
          if (app === 'digitacao') {
            await p.getByText('Livre', { exact: true }).first().click()
            await p.locator('.kz-pc-projeto .kz-dig:visible').first().waitFor()
            await quadro(p, app, 'livre')
          } else await p.locator('.kz-ofi-rodadas:visible').first().waitFor()
        })
      }
      for (const app of apps) {
        if (faixa) await conferir('aula', app, () => aula(p, app, faixa))
        await conferir('trilha', app, () => trilha(p, app, family))
        if (family)
          await conferir('demonstracao', app, () => demo(p, app, infantil || 'realizador'))
      }
      if (!family) {
        const status = await go(p, '/atividades')
        registrar('avulsas', {
          status,
          links: await p.locator('a[href*="/atividade/"]').count(),
        })
      }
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
