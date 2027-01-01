import { test, type Page, type Request as Pedido } from '@playwright/test'
import {
  lerContas,
  entrarNaBorda,
  codigoDeAcesso,
  novaPessoa,
  registrar,
  borda,
  mascarar,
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
const porPagina = new Map<Page, { faixa: string; telas: Set<string> }>()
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
// Só observar o tráfego. Não registrar endereços, cabeçalhos ou identificadores.
function observarLeituras(p: Page, faixa: string) {
  const pendentes = new Map<Pedido, { tipo: string; desde: number; origem: string }>()
  const contagem: Record<string, number> = {}
  const contar = (tipo: string) => {
    contagem[tipo] = (contagem[tipo] ?? 0) + 1
  }
  let navegacao = 0
  let saida = 0
  const tela = () => {
    const rota = new URL(p.url()).pathname
    if (rota.startsWith('/bibliotecas/atividade/')) return 'abertura'
    if (rota.startsWith('/bibliotecas/tentativa/')) return 'jogo'
    return local(p)
  }
  p.on('request', (r) => {
    const u = new URL(r.url())
    if (u.origin !== kids) return
    const path = u.pathname
    if (path === '/api/study/leave') saida = Date.now()
    if (r.isNavigationRequest()) navegacao = Date.now()
    if (r.method() !== 'GET') return
    const tipo =
      path.startsWith('/api/bibliotecas/tentativas/') && path.split('/').length === 5
        ? r.headers()['content-type']
          ? 'partida'
          : 'andamento'
        : path.startsWith('/api/bibliotecas/vizinhas/')
          ? 'atalhos'
          : path.startsWith('/bibliotecas/atividade/')
            ? r.isNavigationRequest()
              ? 'ficha'
              : r.headers().rsc
                ? 'segmento'
                : 'outro'
            : path === '/api/meu-computador'
              ? 'computador'
              : path === '/api/members/gamification/ranking'
                ? 'ranking'
                : null
    if (!tipo) return
    const origem = tela()
    const anterior = [...pendentes.keys()].find((k) => k.url() === r.url())
    if (anterior) {
      const antes = pendentes.get(anterior)!
      contar('simultaneas-' + antes.tipo + '-' + tipo)
      if (tipo === 'partida')
        registrar('sobreposicao', {
          faixa,
          origem,
          tipo,
          anterior: antes.tipo,
          intervalo: Date.now() - antes.desde,
        })
    }
    pendentes.set(r, { tipo, desde: Date.now(), origem })
    contar('iniciada-' + tipo)
  })
  p.on('requestfinished', (r) => {
    const dados = pendentes.get(r)
    if (dados) contar('concluida-' + dados.tipo)
    pendentes.delete(r)
  })
  p.on('requestfailed', (r) => {
    const dados = pendentes.get(r)
    if (!dados) return
    pendentes.delete(r)
    const { tipo, origem, desde } = dados
    contar('cancelada-' + tipo)
    registrar('interrupcao', {
      faixa,
      origem,
      tipo,
      atual: tela(),
      duracao: Date.now() - desde,
      troca: navegacao >= desde,
      saida: saida >= desde,
      abortada: r.failure()?.errorText === 'net::ERR_ABORTED',
    })
  })
  return () => registrar('leituras', { faixa, ...contagem })
}
async function go(p: Page, path: string) {
  const u = new URL(path, p.url())
  if (![familia, kids].includes(u.origin) || u.origin !== new URL(p.url()).origin) throw Error()
  const response = await p.goto(u.href, { waitUntil: 'domcontentloaded' })
  const faixa = porPagina.get(p)?.faixa
  await p.waitForTimeout(faixa === 'construtor' || faixa === 'arquiteto' ? 350 : 550)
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
  const { faixa: esperada, telas: contagem } = porPagina.get(p)!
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
  contagem.add(app + '/' + onde)
  return dados.faixa
}
async function link(p: Page, s: string) {
  const a = p.locator(s).first()
  return (await a.count()) ? a.getAttribute('href') : null
}
async function aula(p: Page, app: App, faixa: string) {
  const status = await go(p, '/cursos/' + app + '-' + faixa)
  await p
    .locator('a[href*="/aulas/"]')
    .first()
    .waitFor({ state: 'attached', timeout: 6500 })
    .catch(() => {})
  const mais = p.getByRole('button', { name: /^Ver mais( aulas| (\d+ )?módulos?)?$/i }).first()
  if (await mais.isVisible()) await mais.click()
  const modulos = p.locator('main button[aria-expanded="false"]').filter({ hasText: /Módulo/i })
  for (let i = 0; i < 10 && (await modulos.count()); i++) {
    if (!(await modulos.first().isVisible())) break
    await modulos.first().click()
  }
  const aulas = [...new Set((await links(p, 'a[href*="/aulas/"]')).map((x) => new URL(x).pathname))]
  registrar('curso disponível', { faixa, app, status, aulas: aulas.length })
  let erros = 0
  for (const [n, prox] of aulas.entries()) {
    try {
      registrar('abrindo aula', { faixa, app, n })
      try {
        await umaAula(p, app, prox)
      } catch (e) {
        registrar('repetir aula', {
          faixa,
          app,
          n,
          linha: String((e as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1],
        })
        await umaAula(p, app, prox)
      }
    } catch {
      erros++
      registrar('problema aula', { faixa, app, n, ...(await estado(p)) })
    }
  }
  if (erros || !aulas.length) throw Error()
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
async function links(p: Page, sel: string) {
  const result = await p
    .locator(sel)
    .evaluateAll((xs) => xs.map((a) => (a as HTMLAnchorElement).href))
  return [...new Set(result.filter((x) => new URL(x).origin === kids))]
}
// Só na partida de equipe já aberta. Para conferir a recuperação, o mesmo pedido
// deve retornar a mesma partida, sem reiniciar, responder ou concluir a atividade.
async function trilha(p: Page, app: App, faixa: string) {
  await go(p, '/trilhas')
  const a = p.locator('a[href*="/trilhas/"]').filter({ hasText: dicas[app] }).first()
  await a.waitFor({ state: 'attached' })
  const alvo = await a.getAttribute('href')
  if (!alvo) throw Error()
  await go(p, alvo)
  const seletor = 'a[href*="/biblioteca/"],a[href^="/bibliotecas/"]'
  await p.locator(seletor).first().waitFor({ state: 'attached' })
  const libs = await links(p, seletor)
  registrar('etapas', { app, faixa, total: libs.length })
  let erros = 0
  const vistos = new Set<string>()
  for (const [nivel, lib] of libs.entries()) {
    const end = new URL(lib)
    const direto = end.pathname.startsWith('/bibliotecas/atividade/')
    const id = direto ? end.searchParams.get('biblioteca') : end.pathname.split('/').pop()
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      erros++
      continue
    }
    const jogos = 'a[href*="/bibliotecas/atividade/"]'
    for (const avulsa of [false, true]) {
      const onde = avulsa ? 'avulsa' : 'pela trilha'
      try {
        await go(p, avulsa ? '/bibliotecas/' + id : lib)
        const ficha = new URL(p.url()).pathname.startsWith('/bibliotecas/atividade/')
        if (!ficha) await p.locator(jogos).first().waitFor({ state: 'attached', timeout: 9000 })
        // Conferir também os mapas em repouso, mantendo a navegação rápida nos demais.
        if (!ficha && avulsa && nivel === 0) {
          await p.waitForTimeout(3000)
          registrar('repouso', { faixa, app })
        }
        const itens = ficha ? [p.url()] : await links(p, jogos)
        registrar('mapa', { faixa, app, nivel, onde, itens: itens.length, ficha })
        for (const [j, item] of itens.entries()) {
          if (!avulsa && j > 0) break
          try {
            if (!ficha) await go(p, item)
            registrar('abrindo atividade', { faixa, app, nivel, j, onde })
            try {
              if (faixa === 'faisca' && avulsa && nivel === 0 && j === 0) {
                const botao = p.getByRole('button', { name: 'Para o adulto', exact: true }).first()
                await botao.waitFor()
                const consulta = p
                  .waitForResponse(
                    (r) =>
                      r.request().method() === 'GET' &&
                      new URL(r.url()).pathname.startsWith('/api/bibliotecas/tentativas/'),
                    { timeout: 11500 },
                  )
                  .catch(() => null)
                await botao.click()
                const modal = p.getByRole('dialog', { name: 'Para o adulto' })
                const resposta = await consulta
                await modal
                  .getByText(/\d+ de \d+ rodadas feitas/i)
                  .first()
                  .waitFor({ state: 'attached', timeout: 3000 })
                registrar('rodadas do adulto', { faixa, app, status: resposta?.status() })
                await modal.getByRole('button', { name: 'Voltar ao jogo' }).click()
                await modal.waitFor({ state: 'hidden' })
                if (!resposta?.ok()) erros++
              }
              await abrirJogo(p, app, onde)
            } catch (e) {
              registrar('repetir atividade', {
                faixa,
                app,
                nivel,
                j,
                onde,
                linha: String((e as Error).stack).match(/navegacao.spec.ts:(\d+)/)?.[1],
                ...(await estado(p)),
              })
              await p.waitForTimeout(1500)
              await go(p, item)
              await abrirJogo(p, app, onde)
            }
            if (
              !avulsa &&
              nivel === 2 &&
              j === 0 &&
              ((faixa === 'construtor' && app === 'empreendedorismo') ||
                (faixa === 'faisca' && app === 'digitacao'))
            ) {
              // Esperar o envio periódico natural do player, sem forjar tempo ou rodadas.
              const dados = await p.evaluate(async () => {
                // O player só lê response.ok. Ler a cópia no navegador para não depender
                // do término da transferência de um corpo que a aplicação não consome.
                const enviar = window.fetch
                return new Promise<{ enviados: number; gravados: number; status: number }>(
                  (resolve, reject) => {
                    const timer = window.setTimeout(() => {
                      window.fetch = enviar
                      reject(new Error('Sem recibo dentro do prazo'))
                    }, 48000)
                    window.fetch = async (recurso, opcoes) => {
                      const req = recurso instanceof Request ? recurso : null
                      const u = new URL(req ? req.url : String(recurso), location.href)
                      const monitorar =
                        u.origin === location.origin &&
                        u.pathname.startsWith('/api/bibliotecas/tentativas/') &&
                        u.pathname.endsWith('/measurements') &&
                        (opcoes?.method || req?.method) === 'POST'
                      if (!monitorar) return enviar.call(window, recurso, opcoes)
                      window.fetch = enviar
                      const resposta = await enviar.call(window, recurso, opcoes)
                      const copia = resposta.clone()
                      void (async () => {
                        const enviados = JSON.parse(String(opcoes?.body)).items.length
                        const gravados = copia.ok ? (await copia.json()).recorded : 0
                        clearTimeout(timer)
                        resolve({ enviados, gravados, status: copia.status })
                      })().catch(reject)
                      return resposta
                    }
                  },
                )
              })
              const { enviados, gravados } = dados
              registrar('medicao', { faixa, app, ...dados })
              if (!gravados || enviados !== gravados) throw Error('Lote sem confirmação')
            }
            vistos.add(new URL(item).pathname)
          } catch (e) {
            erros++
            registrar('problema atividade', { faixa, app, nivel, j, onde, ...(await estado(p)) })
          }
        }
      } catch {
        erros++
        registrar('problema mapa', { faixa, app, nivel, onde, ...(await estado(p)) })
      }
    }
  }
  registrar('atividades conferidas', { faixa, app, quantidade: vistos.size, erros })
  if (erros || vistos.size !== 10 || libs.length !== 4) throw Error()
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
    await comecar.click()
  }
  await jogo.waitFor({ timeout: 15000 })
  if (app === 'digitacao')
    await jogo
      .locator('button.kz-dig-tecla:enabled:visible')
      .first()
      .click({ trial: true, timeout: 7000 })
  await quadro(p, app, nome)
}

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
    registrar('identidade', {
      status: r.status,
      presente: !!u,
      conta: !!u && u.id === c.admin.userId,
      emailCorreto: !!u && u.email === c.admin.email,
      equipe: !!u && ['admin', 'superadmin', 'staff'].includes(u.role),
      responsavel: !!u && u.role === 'customer',
    })
    if (
      !u ||
      u.id !== c.admin.userId ||
      u.email !== c.admin.email ||
      !['admin', 'superadmin', 'staff'].includes(u.role)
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
    const publicNickname = 'Visual ' + nomes[i]
    const birthDate = datas[i]
    const perfil = anteriores.find(
      (x) => x.publicNickname === publicNickname && x.birthDate === birthDate,
    )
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
  async function verificar(faixa: string, i: number) {
    const contagem = new Set<string>()
    registrar('perfil', { faixa })
    const id = alvos.get(faixa)
    if (!id) {
      problemas.push(faixa + '/perfil')
      return
    }
    const pessoa = await novaPessoa(browser, 'Kids')
    const p = pessoa.page
    await p.setViewportSize({ width: 1366, height: 900 })
    porPagina.set(p, { faixa, telas: contagem })
    p.setDefaultTimeout(13500)
    p.setDefaultNavigationTimeout(50000)
    let erros = 0
    const leituras = observarLeituras(p, faixa)
    p.on('pageerror', () => erros++)
    let etapa = 'entrada'
    let ultimos: number[] = []
    const janela: number[] = []
    const relogio = {
      beat: 0,
      pause: 0,
      picoMinuto: 0,
      lidos: 0,
      avancou: false,
      falhas: 0,
      semKeepalive: 0,
    }
    let inicio: number | null = null
    const rotaTempo = kids + '/api/usage/heartbeat'
    // O Chromium transfere o keepalive para fora da página durante a navegação.
    // Anotar só instante e ação na própria aba de teste, sem alterar o envio.
    await p.addInitScript((rota) => {
      if (window !== window.top || location.origin !== new URL(rota).origin) return
      // Relacionar os 499 do servidor à saída efetiva do documento.
      // Registrar somente o instante UTC e a categoria da tela antiga.
      window.addEventListener('pagehide', () => {
        const log = JSON.parse(sessionStorage.getItem('qa-trocas') ?? '[]')
        const path = location.pathname
        const via = path.startsWith('/bibliotecas/atividade/')
          ? 'abertura'
          : path.startsWith('/bibliotecas/tentativa/')
            ? 'jogo'
            : path.startsWith('/bibliotecas/')
              ? 'mapa'
              : path.startsWith('/trilhas')
                ? 'trilha'
                : path.startsWith('/meu-computador')
                  ? 'computador'
                  : 'outra'
        log.push([Date.now(), via])
        sessionStorage.setItem('qa-trocas', JSON.stringify(log))
      })
      const original = window.fetch
      window.fetch = function (resource, options) {
        const resposta = original.call(window, resource, options)
        try {
          const destino = resource instanceof Request ? resource.url : String(resource)
          if (new URL(destino, location.href).href === rota && typeof options?.body === 'string') {
            const action = JSON.parse(options.body).action
            if (action === 'beat' || action === 'pause') {
              const log = JSON.parse(sessionStorage.getItem('qa-uso') ?? '[]')
              log.push([Date.now(), action, options.keepalive === true])
              sessionStorage.setItem('qa-uso', JSON.stringify(log))
            }
          }
        } catch {}
        return resposta
      }
    }, rotaTempo)
    p.on('response', (r) => {
      const url = new URL(r.url())
      if (r.url() === rotaTempo) {
        if (!r.ok()) relogio.falhas++
        else if (r.request().postDataJSON()?.action === 'beat') {
          // Algumas páginas saem antes de o Playwright ler o corpo. Os códigos de
          // todas as pausas, inclusive na saída, também são conferidos no Railway.
          void r
            .json()
            .then((dados) => {
              if (typeof dados?.todaySeconds !== 'number' || !dados.counted) return
              relogio.lidos++
              inicio ??= dados.todaySeconds
              if (dados.todaySeconds > inicio!) relogio.avancou = true
            })
            .catch(() => {})
        }
      }
      if (
        url.origin === kids &&
        url.pathname.startsWith('/api/bibliotecas/') &&
        (url.pathname.includes('/fichas/') || url.pathname.endsWith('/measurements'))
      ) {
        const tipo = url.pathname.includes('/fichas/') ? 'ficha' : 'medicao'
        registrar('rede', { faixa, tipo, status: r.status() })
        if (r.status() >= 500) problemas.push(faixa + '/' + tipo)
      }
      if (r.status() >= 400 && new URL(r.url()).origin === kids) {
        ultimos.push(r.status())
        const u = new URL(r.url())
        const via = u.pathname
          .split('/')
          .filter((x) =>
            [
              'api',
              'atividades',
              'tentativas',
              'usage',
              'heartbeat',
              'measurements',
              'fichas',
              'attempts',
              'activities',
              'bibliotecas',
              'activity-library',
              'cursos',
              'aulas',
              'start',
              'steps',
              'trilhas',
              'open',
              'missions',
              'jogos',
              'activity-attempts',
              'comecar',
              'iniciar',
              'save',
              'sync',
            ].includes(x),
          )
          .join('/')
        registrar('resposta', {
          faixa,
          etapa,
          status: r.status(),
          metodo: r.request().method(),
          via,
        })
      }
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
      if (i === 4 || i === 6) token = await login()
      const pedir = () => codigoDeAcesso(c, token, { profileId: id, name: 'Teste' }, faixa)
      const codigo = await pedir().catch(async (error: unknown) => {
        const motivo = String((error as Error).message).match(
          /: (STUDY_AUTHORITY_UNAVAILABLE|TOO_MANY_REQUESTS)$/,
        )?.[1]
        if (!motivo) throw error
        const pausa = motivo === 'TOO_MANY_REQUESTS' ? 180000 : 15000
        registrar('aguardar entrada', { faixa, motivo, pausa })
        await p.waitForTimeout(pausa)
        if (pausa > 60000) token = await login()
        return pedir()
      })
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
        await conferir(app, 'biblioteca', () => trilha(p, app, faixa))
      }
      if (faixa === 'arquiteto') {
        etapa = 'saída com duas abas'
        // Usar o menu oficial da conta fictícia. A página da primeira aba fica aberta.
        await go(p, '/meu-computador')
        const segunda = await p.context().newPage()
        const leiturasSaida = observarLeituras(segunda, faixa + '-saida')
        segunda.setDefaultTimeout(15000)
        const ativo = segunda.waitForResponse((r) => r.url() === rotaTempo && r.ok())
        await segunda.goto(kids + '/meu-computador', { waitUntil: 'domcontentloaded' })
        await ativo
        await segunda
          .getByRole('button', { name: /^Menu da conta/ })
          .filter({ visible: true })
          .first()
          .click()
        const saida = segunda.waitForResponse((r) => r.url() === kids + '/api/study/leave')
        await segunda
          .getByRole('button', { name: 'Sair', exact: true })
          .filter({ visible: true })
          .first()
          .click()
        const saiu = await saida
        if (!saiu.ok()) throw Error('Falha na saída')
        await segunda.waitForURL((u) => u.pathname.startsWith('/login'), { timeout: 18000 })
        await p.bringToFront()
        await p
          .getByRole('dialog', { name: /O perfil mudou em outra aba|Entre de novo para continuar/ })
          .first()
          .waitFor({ timeout: 15000 })
        const total = () =>
          p.evaluate(() => JSON.parse(sessionStorage.getItem('qa-uso') ?? '[]').length as number)
        const anterior = await total()
        const visivel = await p.evaluate(() => document.visibilityState === 'visible')
        await p.waitForTimeout(17500)
        const depois = await total()
        registrar('saida', {
          faixa,
          status: saiu.status(),
          visivel,
          depoisDaSaida: depois - anterior,
        })
        if (!visivel || anterior !== depois) throw Error('Emissão em página encerrada')
        leiturasSaida()
        await segunda.close()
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
      const log = await p
        .evaluate(
          () =>
            JSON.parse(sessionStorage.getItem('qa-uso') ?? '[]') as [
              number,
              'beat' | 'pause',
              boolean,
            ][],
        )
        .catch(() => [])
      for (const [agora, acao, protegido] of log) {
        if (!protegido) relogio.semKeepalive++
        relogio[acao]++
        janela.push(agora)
        while (janela.length && janela[0] <= agora - 60_000) janela.shift()
        relogio.picoMinuto = Math.max(relogio.picoMinuto, janela.length)
      }
      const trocas = await p
        .evaluate(() => JSON.parse(sessionStorage.getItem('qa-trocas') ?? '[]'))
        .catch(() => [])
      registrar('saidas das telas', { faixa, trocas })
      leituras()
      registrar('relogio', { faixa, ...relogio })
      if (
        !relogio.beat ||
        !relogio.pause ||
        relogio.falhas ||
        !relogio.avancou ||
        relogio.semKeepalive
      )
        problemas.push(faixa + '/tempo')
      registrar('fim', { faixa, erros, telas: contagem.size })
      if (erros || contagem.size !== 9) problemas.push(faixa + '/cobertura')
      await pessoa.contexto.close()
    }
  }
  let indice = 0
  async function fila() {
    while (indice < faixas.length) {
      const i = indice++
      await verificar(faixas[[2, 5, 6, 0, 1, 3, 4][i]], i)
    }
  }
  // Defasar as entradas dos dois navegadores, sem rajada de códigos na conta fictícia.
  await Promise.all([fila(), new Promise<void>((resolve) => setTimeout(resolve, 60000)).then(fila)])
  if (problemas.length) throw Error(problemas.join(', '))
})
