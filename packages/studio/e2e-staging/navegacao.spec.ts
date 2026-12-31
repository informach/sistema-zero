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
    if (onde === 'aula') {
      if (!dados.dentroDaAula) throw Error()
      const nova = await p.locator('.kz-missao-momentos[data-pratica]').count()
      registrar('barra', { app, nova })
      if (!nova) throw Error()
    }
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
    await p.waitForTimeout(1150)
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
  const lib = await link(p, 'a[href*="/biblioteca/"],a[href^="/bibliotecas/"]')
  registrar('etapas', {
    app,
    biblioteca: !!lib,
    cursos: await p.locator('a[href^="/cursos/"]').count(),
  })
  if (!lib) {
    registrar('sem biblioteca', await estado(p))
    throw Error()
  }
  const status = await go(p, lib)
  registrar('biblioteca da trilha', {
    status,
    app,
    etapa: lib.startsWith('/trilhas/'),
    direta: lib.startsWith('/bibliotecas/'),
    idNaRota: lib.split('?')[0].split('/').length === 5,
  })
  if (!permitida) {
    const aviso = p.getByText('Esta biblioteca não está disponível agora', { exact: true }).first()
    const verificar = async (onde: string) => {
      await aviso.waitFor({ timeout: 16000 })
      const tentar = await p.getByRole('button', { name: /Tentar de novo/i }).count()
      const sair = await p.getByRole('link', { name: 'Voltar às trilhas' }).count()
      const jogos = await p.locator('a[href*="/bibliotecas/atividade/"]').count()
      registrar('autorizacao', { app, onde, tentar, sair, jogos })
      if (tentar || !sair || jogos) throw Error()
    }
    await verificar('trilha')
    const ultimo = lib.split('?')[0].split('/').pop()!
    if (!/^[0-9a-f-]{36}$/i.test(ultimo)) throw Error()
    await go(p, '/bibliotecas/' + ultimo)
    await verificar('avulsa')
    return
  }
  await p.locator('a[href*="/atividade/"]').first().waitFor({ state: 'attached', timeout: 15000 })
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
  if (id && /^[0-9a-f-]{36}$/i.test(id)) {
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
  if (destinos.size !== 20) throw Error()
  return destinos.size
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
      let faixa = family ? 'realizador' : ''
      for (const app of apps) {
        await conferir('Meu Computador', app, async () => {
          await go(p, '/meu-computador')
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
          await conferir('trilha', app, () => trilha(p, app, equipe))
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
        if (equipe) {
          for (const app of apps)
            await conferir('Family na aula', app, () => abrirAulas(p, app, equipe))
        } else {
          for (const app of apps) {
            await go(p, '/cursos/' + app + '-realizador')
            const count = await p.locator('a[href*="/aulas/"]').count()
            registrar('curso comum', { app, count, tags: (await estado(p)).tags })
            if (count) await conferir('Family na aula', app, () => abrirAulas(p, app, false))
          }
        }
        p.on('response', async (r) => {
          if (r.status() < 400 || !r.url().includes('/bibliotecas')) return
          const j = await r.json().catch(() => null)
          const code = j?.error?.code ?? j?.code
          registrar('falha de resposta', {
            status: r.status,
            codigo: typeof code === 'string' && /^[A-Z_]{2,60}$/.test(code) ? code : null,
          })
        })
        for (const [i, child] of (equipe ? [c.adminPerfil] : c.criancas.slice(0, 2)).entries()) {
          try {
            await conferirAcervo(p, child.profileId, !equipe && i === 0)
          } catch {
            registrar('falha na biblioteca', { equipe, i, tags: (await estado(p)).tags })
            problemas.push('biblioteca')
          }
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
