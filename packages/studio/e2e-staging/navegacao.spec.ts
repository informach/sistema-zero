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
  registrar('curso', { app, status, temAula: !!prox })
  if (!prox) throw Error()
  await go(p, prox)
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
  if (!target) return
  await go(p, target)
  const lib = await link(p, 'a[href*="/biblioteca/"],a[href^="/bibliotecas/"]')
  registrar('etapas', {
    app,
    biblioteca: !!lib,
    cursos: await p.locator('a[href^="/cursos/"]').count(),
  })
  if (!lib) return
  await go(p, lib)
  const item = await link(p, 'a[href*="/bibliotecas/atividade/"],a[href*="/atividade/"]')
  registrar('mapa', {
    app,
    jogos: await p.locator('a[href*="/atividade/"]').count(),
  })
  if (!item) return
  const u = new URL(item, p.url())
  const id = u.searchParams.get('biblioteca')
  if (!family && id && /^[0-9a-f-]{36}$/i.test(id)) {
    await go(p, '/bibliotecas/' + id)
    registrar('biblioteca avulsa', {
      app,
      jogos: await p.locator('a[href*="/atividade/"]').count(),
    })
  }
  await go(p, u.href)
  const comecar = p.getByRole('button', { name: /^(Começar|Continuar de onde parei)$/ }).first()
  if (await comecar.isVisible()) await comecar.click()
  await quadro(p, app, 'atividade')
}
async function demo(p: Page, app: App, faixa: string) {
  await go(p, '/aprender/bibliotecas')
  const libs = p.locator('button.sz-card[aria-pressed]')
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
  if (!(await item.count())) return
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
  for (const family of [false, true]) {
    const sistema = family ? 'Family' : 'Kids'
    const pessoa = await novaPessoa(browser, sistema)
    const p = pessoa.page
    p.setDefaultTimeout(15000)
    p.setDefaultNavigationTimeout(60000)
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
        const token = await entrarNaBorda(c, c.familia, 'responsavel')
        const codigo = await codigoDeAcesso(c, token, c.criancas[0]!, sistema)
        await entrarNoKids(c, pessoa, codigo, '/meu-computador')
      } else {
        await p.goto(familia + '/login', { waitUntil: 'domcontentloaded' })
        const login = await p.request.post(familia + '/api/auth/login', {
          data: { email: c.familia.email, password: c.familia.password },
          headers: { origin: familia, accept: 'application/json' },
          maxRedirects: 0,
        })
        registrar('login Family', { status: login.status() })
        if (!login.ok()) throw Error()
      }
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
      registrar('falha', { sistema, etapa })
      problemas.push(sistema + '/' + etapa)
    } finally {
      registrar('fim', { sistema, erros })
      await pessoa.contexto.close()
    }
  }
  if (problemas.length) throw Error(problemas.join(', '))
})
