import { test, type Page } from '@playwright/test'
import {
  lerContas,
  entrarNaBorda,
  codigoDeAcesso,
  novaPessoa,
  registrar,
  borda,
  mascarar,
  codigoDoErro,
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
let esperada = ''
let contagem = new Set<string>()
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
    let problema = false
    for (const largura of [390, 320]) {
      await p.setViewportSize({ width: largura, height: 844 })
      await p.waitForTimeout(700)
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
      registrar('celular', { onde, app, largura, compacto })
      if (
        !compacto ||
        compacto.excesso ||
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
      ['arquiteto', 'realizador'].includes(dados.faixa) &&
      !dados.vinhetas.length
    )
      throw Error()
    if (!dados.band || !dados.estilos.every((v) => v.startsWith('Nunito/'))) throw Error()
    if (
      dados.fora ||
      dados.lateral ||
      dados.quebradas ||
      !dados.fontes.includes('Nunito') ||
      !dados.cartoes
    )
      throw Error()
    if (
      app === 'digitacao' &&
      (dados.teclas < (dados.faixa === 'faisca' ? 1 : 25) || dados.maos !== 2)
    )
      throw Error()
    if (onde === 'aula' && !dados.dentroDaAula) throw Error()
  }

  if (dados.faixa !== esperada) throw Error('faixa incorreta')
  contagem.add(app + '/' + onde)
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
    quantidade: await p.locator('a[href*="/biblioteca/"],a[href^="/bibliotecas/"]').count(),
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
  if (!permitida && !(await p.locator('a[href*="/atividade/"]').count())) {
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
    .getByRole('button', {
      name: /^(Vamos!|Continuar o jogo|Jogar de novo|Começar|Continuar de onde parei|Continuar)$/,
    })
    .first()
  const jogo = p.locator(boards[app] + ':not([inert] *):not([data-demonstracao] *):visible').first()
  await comecar.or(jogo).first().waitFor({ timeout: 12000 })
  if (await comecar.isVisible()) {
    const tamanho = p.viewportSize()!
    const previa = p.locator('[data-demonstracao] [inert] ' + boards[app]).first()
    if (await previa.isVisible()) {
      await p.setViewportSize({ width: 390, height: 844 })
      await p.waitForTimeout(550)
      registrar('exemplo sem interação', {
        app,
        nome,
        min: await previa.evaluate((e) =>
          Math.min(
            1000,
            ...[...e.querySelectorAll('.kz-dig-tecla')]
              .filter((t) => t.getBoundingClientRect().width)
              .map((t) => t.getBoundingClientRect().width),
          ),
        ),
      })
      await p.setViewportSize(tamanho)
    }
    await comecar.click()
  }
  await jogo.waitFor({ timeout: 15000 })
  if (app === 'digitacao')
    await jogo.locator('button.kz-dig-tecla:enabled').first().click({ trial: true, timeout: 7000 })
  await quadro(p, app, nome)
}

const chaves = [
  'c49f9f79-5054-4141-90be-ffde31bb5efe',
  '6b933a45-ff52-4ce7-a5fc-b40b14ba881c',
  '33416c54-2952-4e7e-917e-3bf5e2ce5dbf',
  '7e4547a7-dd36-463d-b631-beedcb72124d',
  '3a7e2fac-aab9-4705-9e31-333360682830',
  '1a8fcfd9-6a2c-47ef-ad39-08ffd17f5c99',
  '847779be-3df2-4210-a4e1-1f0bc5e335fb',
]
const nomes = ['Brisa', 'Rubi', 'Kiwi', 'Tuca', 'Gota', 'Solar', 'Maré']
const datas = [2021, 2019, 2017, 2015, 2013, 2011, 2007].map((y) => y + '-06-15')
test('As sete faixas do Kids em staging', async ({ browser }) => {
  const c = lerContas()
  if (
    c.kids !== kids ||
    c.gateway !== 'https://api-gateway-staging-9fa3.up.railway.app' ||
    !c.admin.email.endsWith('@teste.invalid') ||
    c.admin.userId === c.familia.userId
  )
    throw Error('Ambiente')
  const login = async () => {
    const t = await entrarNaBorda(c, c.admin, 'teste Kids')
    const r = await borda(c, 'GET', '/auth/me', undefined, t)
    const u = r.dados?.user
    if (
      !u ||
      u.id !== c.admin.userId ||
      u.email !== c.admin.email ||
      !['admin', 'superadmin'].includes(u.role)
    )
      throw Error('Conta')
    return t
  }
  let token = await login()
  const lista = async () => {
    const r = await borda(c, 'GET', '/auth/profiles', undefined, token)
    const perfis = r.dados?.profiles
    if (!Array.isArray(perfis) || !perfis.some((x) => x.id === c.adminPerfil.profileId))
      throw Error('Perfis')
    return perfis
  }
  const anteriores = await lista()
  const alvos = new Map<string, string>()
  for (const [i, faixa] of faixas.entries()) {
    if (faixa === 'arquiteto') {
      alvos.set(faixa, c.adminPerfil.profileId)
      continue
    }
    const name = 'Teste Visual ' + nomes[i]
    const publicNickname = 'Visual ' + nomes[i]
    const birthDate = datas[i]
    let perfil = anteriores.find(
      (x) => x.publicNickname === publicNickname && x.birthDate === birthDate,
    )
    if (!perfil) {
      const r = await borda(
        c,
        'POST',
        '/auth/profiles',
        { requestId: chaves[i], name, publicNickname, birthDate, publicProfileEnabled: false },
        token,
      )
      perfil = r.dados?.profile
      registrar('preparo', {
        faixa,
        status: r.status,
        erro: perfil
          ? undefined
          : codigoDoErro(r.dados, r.status)
              .replace(/[^A-Z_0-9]/g, '')
              .slice(0, 55),
      })
    }
    if (
      perfil &&
      perfil.birthDate === birthDate &&
      perfil.publicNickname === publicNickname &&
      perfil.publicProfileEnabled === false &&
      !perfil.voiceInputEnabled &&
      /^[0-9a-f-]{36}$/.test(perfil.id)
    ) {
      mascarar(perfil.id)
      alvos.set(faixa, perfil.id)
    }
  }
  const problemas: string[] = []
  for (const [i, faixa] of faixas.entries()) {
    esperada = faixa
    contagem = new Set()
    registrar('perfil', { faixa })
    const id = alvos.get(faixa)
    if (!id) {
      problemas.push(faixa + '/perfil')
      continue
    }
    const pessoa = await novaPessoa(browser, 'Kids')
    const p = pessoa.page
    p.setDefaultTimeout(13500)
    p.setDefaultNavigationTimeout(50000)
    let erros = 0
    p.on('pageerror', () => erros++)
    let etapa = 'entrada'
    let ultimos: number[] = []
    p.on('response', (r) => {
      if (r.status() >= 400 && new URL(r.url()).origin === kids) ultimos.push(r.status())
    })
    async function conferir(app: App, nome: string, abrir: () => Promise<void>) {
      etapa = nome
      ultimos = []
      try {
        await abrir()
      } catch (e) {
        registrar('pendencia', {
          faixa,
          app,
          nome,
          ultimos: ultimos.slice(-6),
          linha: String((e as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1],
          ...(await estado(p)),
        })
        problemas.push(faixa + '/' + app + '/' + nome)
      }
    }
    try {
      if (i === 4) token = await login()
      const codigo = await codigoDeAcesso(c, token, { profileId: id, name: 'Teste' }, faixa)
      await entrarPeloLink(p, kids)
      if (new URL(p.url()).origin !== kids || local(p) !== '/login') throw Error()
      await p.getByRole('textbox', { name: 'Código de acesso' }).fill(codigo)
      await p.getByRole('button', { name: 'Entrar', exact: true }).click()
      await p.waitForURL((u) => u.pathname === '/meu-computador', { timeout: 16000 })
      for (const app of apps) {
        await conferir(app, 'computador', async () => {
          await go(p, '/meu-computador')
          await p
            .locator('button')
            .filter({ hasText: app === 'digitacao' ? 'Digitação' : 'Oficina de Ideias' })
            .first()
            .click()
          await quadro(p, app, 'computador')
        })
        if (app === 'digitacao')
          await conferir(app, 'livre', async () => {
            await p.getByText('Livre', { exact: true }).first().click()
            await p.locator('.kz-pc-projeto .kz-dig:visible').first().waitFor()
            await quadro(p, app, 'livre')
          })
        await conferir(app, 'aula', () => aula(p, app, faixa))
        await conferir(app, 'biblioteca', () => trilha(p, app, true))
      }
    } catch (e) {
      registrar('falha', {
        faixa,
        etapa,
        ultimos: ultimos.slice(-6),
        motivo: String((e as Error).message).match(/: ([A-Z_0-9]{4,})$/)?.[1],
        ...(await estado(p)),
      })
      problemas.push(faixa + '/' + etapa)
    } finally {
      registrar('fim', { faixa, erros, telas: contagem.size })
      if (erros || contagem.size !== 9) problemas.push(faixa + '/cobertura')
      await pessoa.contexto.close()
    }
  }
  if (problemas.length) throw Error(problemas.join(', '))
})
