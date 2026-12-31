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
  const retry = p.getByRole('button', { name: /Tentar de novo/i }).first()
  if (await retry.isVisible()) {
    registrar(
      'mensagem do mapa',
      (await estado(p)).tags.reduce((o: any, k) => ({ ...o, [k]: true }), {}),
    )
    await retry.click()
    await p.waitForTimeout(3000)
  }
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
test('navegação nas duas plataformas', async ({ browser }) => {
  const c = lerContas()
  if (
    c.kids !== kids ||
    c.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app' ||
    !c.familia.email.endsWith('@teste.invalid')
  )
    throw Error('Ambiente de teste não confirmado')
  const problemas: string[] = []

  for (const perfil of ['Family', 'Kids A', 'Prévia infantil', 'Prévia adulta', 'Kids B']) {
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
        await p.goto(kids + '/meu-computador')
        if (new URL(p.url()).origin !== kids || local(p) !== '/login') throw Error()
        registrar('origem', {
          sistema,
          next: new URL(p.url()).searchParams.get('next') === '/meu-computador',
        })
        await p.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
        await p.getByRole('button', { name: 'Entrar', exact: true }).click()
      } else {
        await p.goto(familia + '/meu-computador')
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

          if (app === 'digitacao') {
            await p.getByText('Livre', { exact: true }).first().click()
            await p.locator('.kz-pc-projeto .kz-dig:visible').first().waitFor()
            await quadro(p, app, 'livre')
            const dig = p.locator('.kz-pc-projeto .kz-dig:visible').first()
            const entrada = p.getByLabel('Seu texto para praticar')
            await entrada.fill('casa')
            await dig.locator('.kz-dig-frase[aria-label="casa"]').waitFor()
            await dig.focus()
            await p.keyboard.type('ca', { delay: 90 })
            await dig.locator('.kz-dig-letra[data-estado="feita"]').nth(1).waitFor()
            registrar('comando', { app, teclas: 2 })
          } else {
            await p.locator('.kz-ofi-rodadas:visible').first().waitFor()
            const escolha = p.locator('.kz-ofi-grupo:visible button[aria-pressed="false"]').first()
            if (await escolha.isVisible()) {
              await escolha.click()
              await p.locator('.kz-ofi-grupo:visible button[aria-pressed="true"]').first().waitFor()
              registrar('comando', { app, escolha: true })
            } else registrar('comando', { app, escolha: false })
          }
        })
      }

      if (!family) {
        for (const app of apps) {
          await conferir('aula', app, () => aula(p, app, faixa))
          if (equipe) await conferir('trilha', app, () => trilha(p, app, false))
        }
        const status = await go(p, '/atividades')
        registrar('entradas', {
          status,
          atividades: await p.locator('a[href*="/atividade/"]').count(),
          materias: await p
            .locator('a')
            .filter({ hasText: /oficina de ideias|empreendedorismo|digitação/i })
            .count(),
        })
      } else {
        const token = await entrarNaBorda(c, conta, perfil)
        for (const alvo of ['adult', 'kids&learner=parents']) {
          const r = await borda(c, 'GET', '/members/catalog?audience=' + alvo, undefined, token)
          const cursos = r.dados?.courses ?? []
          const candidatas = cursos.filter((x: any) =>
            /digitacao|digitação|empreendedorismo|oficina de ideias/i.test(x.slug + ' ' + x.title),
          )
          registrar('catalogo adulto', {
            adulto: alvo === 'adult',
            status: r.status,
            total: cursos.length,
            alvos: candidatas.length,
            acesso: candidatas.filter((x: any) => x.hasAccess).length,
          })
          if (r.status !== 200) throw Error()
        }
        for (const child of equipe ? [c.adminPerfil] : c.criancas.slice(0, 2)) {
          if (!/^[0-9a-f-]{36}$/i.test(child.profileId)) throw Error()
          const status = await go(p, '/aprender/bibliotecas?crianca=' + child.profileId)
          const selected = p.locator('nav[aria-label="Escolher a criança"] a[aria-current]')
          const href = await selected
            .first()
            .getAttribute('href', { timeout: 1200 })
            .catch(() => null)
          const correto =
            !!href && new URL(href, p.url()).searchParams.get('crianca') === child.profileId
          const mais = p.getByRole('button', { name: 'Ver mais bibliotecas' })
          const cards = p.locator('button.sz-card[aria-pressed]')
          const vazio = p.getByText(/Nenhuma biblioteca de atividades liberada para/)
          let paginas = 1
          for (; paginas < 35; paginas++) {
            await p
              .locator(
                'button.sz-card[aria-pressed],button:has-text("Ver mais bibliotecas"), p:has-text("Nenhuma biblioteca de atividades liberada para")',
              )
              .first()
              .waitFor({ timeout: 9000 })
            if (!(await mais.isVisible())) break
            await mais.click()
            await p.waitForTimeout(650)
            await p.waitForFunction(
              () =>
                !Array.from(document.querySelectorAll('button')).some(
                  (x) => x.disabled && x.innerText.includes('Ver mais bibliotecas'),
                ),
            )
          }
          registrar('bibliotecas', {
            status,
            correto,
            paginas,
            total: await cards.count(),
            vazio: await vazio.isVisible(),
            alvos: await cards
              .filter({ hasText: /digitação|oficina de ideias|empreendedorismo/i })
              .count(),
          })
          if (
            status !== 200 ||
            paginas >= 35 ||
            (!(await vazio.isVisible()) && !(await cards.count()))
          )
            throw Error()
        }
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
