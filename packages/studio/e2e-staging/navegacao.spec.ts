import { test, expect, type Page, type Browser } from '@playwright/test'
import {
  borda,
  codigoDeAcesso,
  entrarNaBorda,
  entrarNoKids,
  lerContas,
  mascarar,
  novaPessoa,
  registrar,
} from './staging'

const kids = 'https://community-kids-staging.up.railway.app'
const familia = 'https://community-staging-66f2.up.railway.app'
const c = lerContas()
const faixas = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
const nomes = ['Brisa', 'Rubi', 'Kiwi', 'Tuca', 'Gota', 'Solar', 'Maré']
const datas = [2021, 2019, 2017, 2015, 2013, 2011, 2007].map((y) => y + '-06-15')
const versoes = new Set(['1ec97b48bc5909ba76033caee2e6c60a4724b6cd'])
type Faixa = (typeof faixas)[number]

function confere(condicao: unknown, motivo: string) {
  if (!condicao) throw Error(motivo)
}

function seguranca() {
  confere(
    c.kids === kids && c.gateway === 'https://api-gateway-staging-9fa3.up.railway.app',
    'ambiente',
  )
  confere(
    c.admin.email.endsWith('@teste.invalid') &&
      c.familia.email.endsWith('@teste.invalid') &&
      c.admin.userId !== c.familia.userId,
    'contas fictícias',
  )
}

async function versaoDoSite(p: Page, site: string) {
  const r = await p.goto(site + '/meu-computador')
  const dpl = (await r?.text())?.match(/data-dpl-id="([a-f0-9]{40})"/)?.[1]
  registrar('versão', {
    sistema: site === kids ? 'Kids' : 'Family',
    versao: dpl?.slice(0, 10),
    certa: !!dpl && versoes.has(dpl),
  })
  confere(!!dpl && versoes.has(dpl), 'versão da implantação')
}

async function abrirApp(p: Page, faixa: Faixa) {
  await p.locator('button').filter({ hasText: 'Digitação' }).first().click()
  await expect(p.getByRole('heading', { name: 'Treino de hoje' })).toBeVisible({ timeout: 14000 })
  await expect(p.locator('.kz-pagina-do-pc')).toHaveAttribute('data-band', faixa)
  for (const nome of ['Treino', 'Missões', 'Evolução', 'Livre'])
    await expect(p.getByRole('tab', { name: nome })).toBeVisible()
}

async function cabe(p: Page) {
  const caixa = p.locator('.kz-dig-teclado:visible')
  await expect(caixa).toBeVisible()
  return await caixa.evaluate((el) => {
    const w = window.innerWidth
    const bot = Array.from(el.querySelectorAll<HTMLButtonElement>('button[data-tecla]')).filter(
      (x) => x.offsetWidth > 0,
    )
    return {
      n: bot.length,
      fora: bot.filter(
        (b) => b.getBoundingClientRect().right > w + 2 || b.getBoundingClientRect().left < -2,
      ).length,
      quebra: document.documentElement.scrollWidth > w + 2,
    }
  })
}

async function pelaTela(p: Page) {
  const frase = await p.locator('.kz-dig-frase:visible').getAttribute('aria-label')
  confere(frase, 'frase guiada')
  for (let i = 0; i < (frase?.length ?? 0); i++) {
    const ativa = p
      .locator('.kz-dig-teclado:visible [data-da-vez]')
      .filter({ visible: true })
      .first()
    if (!(await ativa.isVisible()))
      await p.getByRole('button', { name: 'Dica', exact: true }).click()
    const feitos = p.locator('.kz-dig:visible .kz-dig-letra[data-estado=feita]')
    for (let tentativa = 0; tentativa < 3 && (await feitos.count()) === i; tentativa++) {
      const shift = p
        .locator(
          '.kz-dig-teclado:visible button[data-da-vez][data-tecla="Shift"][aria-pressed="false"]',
        )
        .first()
      if (await shift.isVisible()) await shift.click()
      await p
        .locator('.kz-dig-teclado:visible button[data-da-vez]:not([data-tecla="Shift"])')
        .first()
        .click()
    }
    await expect(feitos).toHaveCount(i + 1)
  }
}

async function peloCampo(p: Page) {
  const frase = await p.locator('.kz-dig-frase:visible').getAttribute('aria-label')
  confere(frase, 'texto de treino')
  await p.getByRole('button', { name: 'Usar campo de texto' }).click()
  await p.getByRole('textbox', { name: 'Digite o texto da folha' }).fill(frase!)
}

async function treinar(p: Page, site: string, faixa: Faixa) {
  await abrirApp(p, faixa)
  await p.getByRole('tab', { name: 'Evolução' }).click()
  await expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
    timeout: 25000,
  })
  await expect(p.getByText(/^[1-9][0-9]? de 60$/).first()).toBeVisible()
  await p.getByRole('button', { name: 'Desde o começo' }).click()
  await expect(p.getByText('Primeiro treino registrado', { exact: true })).toBeVisible()
  await p.setViewportSize({ width: 320, height: 750 })
  confere(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
    'histórico estreito',
  )
  await p.getByRole('tab', { name: 'Missões' }).click()
  await expect(p.getByRole('button', { name: 'Ver lições' })).toHaveCount(12)
  const grupo =
    faixa === 'faisca'
      ? p.locator('li').filter({ hasText: 'Conte e toque' })
      : p.locator('.kz-dig-missoes > li').first()
  await grupo.getByRole('button', { name: 'Ver lições' }).click()
  await grupo.getByRole('button', { name: /^(Repetir l|L)ição 3$/i }).click()
  const medidas = await cabe(p)
  confere(medidas.n > 0 && !medidas.fora && !medidas.quebra, 'teclado em 320px')
  if (faixa === 'faisca') {
    const numeros = await p
      .locator('.kz-dig-teclado:visible button[data-tecla]')
      .evaluateAll((xs) => xs.map((x) => x.getAttribute('data-tecla')))
    confere(numeros.join('') === '123', 'números na Faísca')
  }
  await pelaTela(p)
  await expect(p.getByRole('button', { name: /^(Próxima rodada|Terminar treino)$/ })).toBeVisible()
  await p.getByRole('tab', { name: 'Livre' }).click()
  await expect(p.locator('.kz-dig:visible')).toBeVisible()
  registrar('histórico confirmado', {
    sistema: site === kids ? 'Kids' : 'Family',
    faixa,
    largura: 320,
  })
}

let tokenEquipe: { token: string; desde: number } | null = null
async function entraKids(browser: Browser, faixa: Faixa, migrar = false) {
  if (!tokenEquipe || Date.now() - tokenEquipe.desde > 180_000) {
    tokenEquipe = { token: await entrarNaBorda(c, c.admin, 'Equipe Kids'), desde: Date.now() }
  }
  const { token } = tokenEquipe
  const [perfil, dados] = await Promise.all([
    borda(c, 'GET', '/auth/profiles', undefined, token),
    borda(c, 'GET', '/auth/me', undefined, token),
  ])
  confere(dados.dados?.user?.id === c.admin.userId, 'identidade da equipe')
  const i = faixas.indexOf(faixa)
  const p = perfil.dados?.profiles?.find((x: any) =>
    faixa === 'arquiteto'
      ? x.id === c.adminPerfil.profileId
      : x.publicNickname === 'Visual ' + nomes[i] &&
        x.birthDate === datas[i] &&
        x.publicProfileEnabled === false,
  )
  confere(p?.id, 'perfil fictício')
  mascarar(p.id)
  const pessoa = await novaPessoa(browser, 'Kids ' + faixa)
  try {
    await versaoDoSite(pessoa.page, kids)
    const pedir = () => codigoDeAcesso(c, token, { profileId: p.id, name: 'Aceite' }, faixa)
    const codigo = await pedir().catch(async (e: unknown) => {
      const motivo = String((e as Error).message).match(
        /(STUDY_AUTHORITY_UNAVAILABLE|TOO_MANY_REQUESTS)$/,
      )?.[1]
      if (!motivo) throw e
      registrar('aguardar acesso', { faixa, motivo })
      await new Promise((r) => setTimeout(r, motivo === 'TOO_MANY_REQUESTS' ? 60000 : 10000))
      return pedir()
    })
    await entrarNoKids(c, pessoa, codigo, '/meu-computador')
    if (migrar) {
      await pessoa.page.evaluate((perfil) => {
        localStorage.setItem(
          `sz:meu-computador:1:faisca:${perfil}:digitacao:2`,
          JSON.stringify({
            visitas: { 0: '2021-05-04' },
            registros: [],
            sessao: null,
            classicas: ['0-0'],
          }),
        )
      }, p.id)
    }
    return pessoa
  } catch (error) {
    await pessoa.contexto.close()
    throw error
  }
}
async function entraFamily(browser: Browser) {
  const pessoa = await novaPessoa(browser, 'Family')
  const p = pessoa.page
  try {
    await versaoDoSite(p, familia)
    await p.locator('input[type=email]').fill(c.familia.email)
    await p.locator('input[type=password]').fill(c.familia.password)
    await p.getByRole('button', { name: 'Entrar', exact: true }).click()
    await p.waitForURL((u) => u.origin === familia && u.pathname === '/meu-computador', {
      timeout: 35000,
    })
    return pessoa
  } catch (error) {
    await pessoa.contexto.close()
    throw error
  }
}
function falhou(e: unknown, sistema: string, faixa: Faixa) {
  const erro = e as Error
  const locais = [...String(erro.stack).matchAll(/navegacao.spec.ts:(\d+)/g)]
    .map((m) => m[1])
    .slice(0, 4)
  registrar('erro', {
    sistema,
    faixa,
    locais,
    causa: /^[\p{L} ]{3,55}$/u.test(erro.message) ? erro.message : erro.name,
  })
  throw Error(`Falhou ${sistema} ${faixa}`)
}
for (const faixa of faixas)
  test('Meu Computador no Kids ' + faixa, async ({ browser }) => {
    seguranca()
    const pessoa = await entraKids(browser, faixa).catch((e) => falhou(e, 'Kids', faixa))
    try {
      await treinar(pessoa.page, kids, faixa)
    } catch (e) {
      falhou(e, 'Kids', faixa)
    } finally {
      await pessoa.contexto.close()
    }
  })
test('Meu Computador no Family', async ({ browser }) => {
  seguranca()
  const pessoa = await entraFamily(browser).catch((e) => falhou(e, 'Family', 'realizador'))
  try {
    await treinar(pessoa.page, familia, 'realizador')
  } catch (e) {
    falhou(e, 'Family', 'realizador')
  } finally {
    await pessoa.contexto.close()
  }
})

async function jogadorOriginal(p: Page, onde: string) {
  const quadro = p.locator('.kz-dig:visible').first()
  await expect(quadro).toBeVisible({ timeout: 14000 })
  await expect(p.getByRole('heading', { name: 'Treino de hoje' })).toHaveCount(0)
  await expect(quadro.locator('.kz-dig-frase')).toBeVisible()
  registrar('regressão digitação', { onde, meuComputador: false })
}

test('Aula e atividades próprias do Kids', async ({ browser }) => {
  seguranca()
  const faixa = 'construtor'
  const pessoa = await entraKids(browser, faixa).catch((e) => falhou(e, 'Kids', faixa))
  const p = pessoa.page
  const pendencias: string[] = []
  try {
    try {
      const r = await p.goto(kids + '/cursos/digitacao-construtor')
      confere(r?.ok(), 'curso Kids')
      await p.locator('a[href*="/aulas/"]').first().waitFor({ state: 'attached', timeout: 12000 })
      const aula = await p.locator('a[href*="/aulas/"]').first().getAttribute('href')
      confere(aula && new URL(aula, kids).origin === kids, 'link de aula Kids')
      await p.goto(new URL(aula!, kids).href)
      for (let i = 0; i < 4 && !(await p.locator('.kz-dig:visible').count()); i++) {
        const next = p
          .getByRole('button', {
            name: /^(Faça você|Ir para a prática|Ver a prática|Praticar|Pular vídeo|Avançar|Próxima parte)/i,
          })
          .first()
        if (!(await next.isVisible()) || !(await next.isEnabled())) break
        await next.click()
        await p.waitForTimeout(750)
      }
      await jogadorOriginal(p, 'Aula Kids')
    } catch (e) {
      pendencias.push('aula')
      registrar('regressão pendente', {
        sistema: 'Kids',
        onde: 'aula',
        locais: [...String((e as Error).stack).matchAll(/navegacao.spec.ts:(\d+)/g)]
          .map((m) => m[1])
          .slice(0, 3),
      })
    }
    await p.goto(kids + '/trilhas')
    const trilha = p
      .locator('a[href*="/trilhas/"]')
      .filter({ hasText: /digitação|digitar/i })
      .first()
    const alvo = await trilha.getAttribute('href')
    confere(alvo && new URL(alvo, kids).origin === kids, 'trilha de digitação')
    await p.goto(new URL(alvo!, kids).href)
    const destino = await p
      .locator('a[href*="/biblioteca/"], a[href^="/bibliotecas/"]')
      .first()
      .getAttribute('href')
    confere(destino && new URL(destino, kids).origin === kids, 'biblioteca de digitação')
    const lib = new URL(destino!, kids)
    await p.goto(lib.href)
    const ficha = lib.pathname.startsWith('/bibliotecas/atividade/')
    const item = ficha
      ? lib.href
      : await p.locator('a[href*="/bibliotecas/atividade/"]').first().getAttribute('href')
    confere(item && new URL(item, kids).origin === kids, 'ficha de atividade Kids')
    if (!ficha) await p.goto(new URL(item!, kids).href)
    if (!(await p.locator('.kz-dig:visible').count())) {
      const botao = p
        .getByRole('button', {
          name: /^(Vamos!|Começar|Continuar|Jogar|Abrir atividade|Começar atividade|Praticar|Entrar)/i,
        })
        .first()
      await botao.click({ timeout: 12000 })
    }
    await jogadorOriginal(p, 'Atividade pela biblioteca Kids')
    // Entrar pela rota avulsa da ficha e retomar a tentativa autorizada existente.
    const id = lib.searchParams.get('biblioteca') ?? lib.pathname.split('/').at(-1)
    if (id && /^[a-f0-9-]{36}$/.test(id)) {
      const direta = new URL('/bibliotecas/' + id, kids)
      await p.goto(direta.href)
      const primeiro = await p
        .locator('a[href*="/bibliotecas/atividade/"]')
        .first()
        .getAttribute('href')
      confere(primeiro && new URL(primeiro, kids).origin === kids, 'link direto de atividade Kids')
      await p.goto(new URL(primeiro!, kids).href)
      if (!(await p.locator('.kz-dig:visible').count()))
        await p
          .getByRole('button', {
            name: /^(Vamos!|Começar|Continuar|Jogar|Abrir atividade|Começar atividade|Praticar|Entrar)/i,
          })
          .first()
          .click({ timeout: 12000 })
      await jogadorOriginal(p, 'Atividade avulsa Kids')
    }
    confere(!pendencias.length, 'regressão Kids pendente')
  } catch (e) {
    falhou(e, 'Kids', faixa)
  } finally {
    await pessoa.contexto.close()
  }
})

test('Biblioteca e demonstração existente no Family', async ({ browser }) => {
  seguranca()
  const pessoa = await entraFamily(browser).catch((e) => falhou(e, 'Family', 'realizador'))
  const p = pessoa.page
  try {
    const token = await entrarNaBorda(c, c.familia, 'Família comum')
    const id = c.criancas[1]?.profileId
    confere(id && /^[a-f0-9-]{36}$/.test(id), 'perfil fictício do Family')
    mascarar(id!)
    const pagina = await p.goto(familia + '/aprender/bibliotecas?crianca=' + id)
    confere(pagina?.ok(), 'bibliotecas Family')
    await expect(p.locator('main')).toBeVisible()
    await expect(p.getByRole('heading', { name: 'Treino de hoje' })).toHaveCount(0)
    registrar('regressão catálogo', { sistema: 'Family', status: pagina?.status() })
    const r = await borda(
      c,
      'GET',
      '/members/parents/children/' + id + '/activity-demos',
      undefined,
      token,
    )
    const registros = r.dados?.page?.items ?? r.dados?.items
    confere(
      r.status === 200 && Array.isArray(registros) && registros.length,
      'demonstração já existente',
    )
    let dig = false
    for (const x of registros.slice(0, 40)) {
      if (!x?.revisionId || !x?.variantId) continue
      const caminho = new URL('/aprender/bibliotecas/experimentar', familia)
      caminho.search = new URLSearchParams({
        crianca: id!,
        revisao: x.revisionId,
        variante: x.variantId,
      }).toString()
      await p.goto(caminho.href)
      await p.locator('.kz-dig:visible,.kz-ofi:visible').first().waitFor({ timeout: 12000 })
      if (await p.locator('.kz-dig:visible').count()) {
        await jogadorOriginal(p, 'Atividade avulsa Family')
        dig = true
        break
      }
    }
    confere(dig, 'demonstração de Digitação Family')
    // A audiência de cursos nunca é ajustada para preparar este teste.
    const curso = await p.goto(familia + '/cursos/digitacao-realizador')
    if (!curso?.ok()) registrar('curso Family', { disponivel: false, status: curso?.status() })
    else {
      const link = p.locator('a[href*="/aulas/"]').first()
      const href = await link.getAttribute('href', { timeout: 6000 }).catch(() => null)
      if (href && new URL(href, familia).origin === familia) {
        const aula = await p.goto(new URL(href, familia).href)
        confere(aula?.ok(), 'aula Family')
        await expect(p.getByRole('heading', { name: 'Treino de hoje' })).toHaveCount(0)
        registrar('curso Family', {
          disponivel: true,
          aula: aula?.status(),
          dig: (await p.locator('.kz-dig:visible').count()) > 0,
        })
      } else registrar('curso Family', { disponivel: false, status: curso.status() })
    }
  } catch (e) {
    falhou(e, 'Family', 'realizador')
  } finally {
    await pessoa.contexto.close()
  }
})

async function medidaNaTela(p: Page, demorar: boolean) {
  const teclado = p.locator('.kz-dig-teclado:visible')
  const frase = await p.locator('.kz-dig-frase:visible').getAttribute('aria-label')
  confere(frase, 'amostra de ritmo')
  const acentos: Record<string, string> = {
    '\u0301': '´',
    '\u0303': '~',
    '\u0302': '^',
    '\u0300': '`',
  }
  const shift: Record<string, string> = { '!': '1', '?': '/', $: '4', ':': ';', '^': '~', '`': '´' }
  const tocar = async (tecla: string) => {
    const grande = tecla.toLowerCase() !== tecla && tecla.toLowerCase() !== tecla.toUpperCase()
    if (grande || shift[tecla]) await teclado.locator('button[data-tecla="Shift"]').first().click()
    await teclado
      .locator('button[data-tecla=' + JSON.stringify(shift[tecla] ?? tecla.toLowerCase()) + ']')
      .first()
      .click()
  }
  for (const [i, letra] of [...frase!].entries()) {
    const [base, marca] = [...letra.normalize('NFD')]
    const sinal = letra.toLowerCase() !== 'ç' && marca && acentos[marca]
    if (sinal) await tocar(sinal)
    await tocar(sinal ? base! : letra)
    if (i === 0 && demorar) await p.waitForTimeout(15500)
  }
}
async function medirFamily(p: Page) {
  await abrirApp(p, 'realizador')
  await p.getByRole('tab', { name: 'Evolução' }).click()
  await p.getByLabel('Forma de digitar').selectOption('tela')
  for (let n = 0; n < 2; n++) {
    await p.getByRole('button', { name: 'Medir meu ritmo' }).click()
    for (let i = 0; i < 3; i++) {
      await medidaNaTela(p, i === 0)
      const avancar = i < 2 ? 'Próxima rodada' : 'Terminar treino'
      await p.getByRole('button', { name: avancar, exact: true }).click()
    }
    await p.getByLabel('Forma de digitar').selectOption('tela')
    await expect(
      p.getByText('Medição guardada. Você pode comparar as amostras em Evolução.'),
    ).toBeVisible()
  }
  await expect(p.getByText('Toques por minuto', { exact: true })).toBeVisible()
  await p.getByRole('button', { name: 'Tempo', exact: true }).click()
  await expect(p.getByText('Tempo de digitação', { exact: true })).toBeVisible()
  await p.getByRole('button', { name: 'Precisão', exact: true }).click()
  await expect(p.getByText('Acertos de primeira', { exact: true }).first()).toBeVisible()
  await p.getByText('Todas as medições comparáveis', { exact: true }).click()
  await expect(p.getByText('Atual', { exact: false }).first()).toBeVisible()
  await expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
    timeout: 25000,
  })
  registrar('ritmo design system', {
    sistema: 'Family',
    amostras: 2,
    ritmo: true,
    tempo: true,
    precisao: true,
  })
}

test('Primeiro treino na Faísca recuperado no Inventor em outro navegador', async ({ browser }) => {
  seguranca()
  const pessoa = await entraKids(browser, 'inventor', true)
  const p = pessoa.page
  try {
    await abrirApp(p, 'inventor')
    await p.getByRole('tab', { name: 'Evolução' }).click()
    await p.getByRole('button', { name: 'Desde o começo' }).click()
    await expect(p.getByText(/04\/05\/2021 na faixa Faísca/)).toBeVisible()
    await expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
      timeout: 25000,
    })
    const cookies = (await pessoa.contexto.storageState()).cookies
    const outro = await browser.newContext({
      storageState: { cookies, origins: [] },
      viewport: { width: 320, height: 750 },
      locale: 'pt-BR',
      timezoneId: 'America/Sao_Paulo',
    })
    try {
      const pagina = await outro.newPage()
      await pagina.goto(kids + '/meu-computador')
      await abrirApp(pagina, 'inventor')
      await pagina.getByRole('tab', { name: 'Evolução' }).click()
      await pagina.getByRole('button', { name: 'Desde o começo' }).click()
      await expect(pagina.getByText(/04\/05\/2021 na faixa Faísca/)).toBeVisible({ timeout: 25000 })
      registrar('percurso entre faixas', {
        praticaInicial: 'faisca',
        faixaAtual: 'inventor',
        recuperado: true,
        cache: 'novo',
      })
    } finally {
      await outro.close()
    }
  } catch (e) {
    falhou(e, 'Kids', 'inventor')
  } finally {
    await pessoa.contexto.close()
  }
})

test('Fila de sincronização mantém um envio ativo e agrega as rodadas seguintes no Family', async ({
  browser,
}) => {
  seguranca()
  const pessoa = await entraFamily(browser)
  const p = pessoa.page
  let liberar!: () => void
  let sinalizar!: () => void
  const segurar = new Promise<void>((resolve) => {
    liberar = resolve
  })
  const enviado = new Promise<void>((resolve) => {
    sinalizar = resolve
  })
  let envios = 0
  let falhas = 0
  try {
    await abrirApp(p, 'realizador')
    await p.getByRole('tab', { name: 'Evolução' }).click()
    await expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
      timeout: 25000,
    })
    await p.getByLabel('Forma de digitar').selectOption('tela')
    await expect(p.getByText('Toques por minuto', { exact: true })).toBeVisible()
    await p.getByRole('button', { name: 'Tempo', exact: true }).click()
    await expect(p.getByText('Tempo de digitação', { exact: true })).toBeVisible()
    await p.getByRole('button', { name: 'Precisão', exact: true }).click()
    await expect(p.getByText('Acertos de primeira', { exact: true }).first()).toBeVisible()
    await p.route('**/api/meu-computador/digitacao', async (r) => {
      if (r.request().method() === 'PUT') {
        envios++
        if (envios === 1) {
          sinalizar()
          await segurar
        }
      }
      await r.continue()
    })
    p.on('requestfailed', (req) => {
      if (req.method() === 'PUT' && new URL(req.url()).pathname === '/api/meu-computador/digitacao')
        falhas++
    })
    await p.getByRole('tab', { name: 'Missões' }).click()
    const grupo = p.locator('.kz-dig-missoes > li').first()
    await grupo.getByRole('button', { name: 'Ver lições' }).click()
    await grupo.getByRole('button', { name: 'Repetir lição 1', exact: true }).click()
    await peloCampo(p)
    await Promise.race([
      enviado,
      p.waitForTimeout(8000).then(() => {
        throw Error('primeiro envio')
      }),
    ])
    await p.getByRole('button', { name: 'Próxima rodada' }).click()
    await peloCampo(p)
    await p.getByRole('button', { name: 'Próxima rodada' }).click()
    await peloCampo(p)
    await p.getByRole('button', { name: 'Terminar treino' }).click()
    confere(envios === 1 && !falhas, 'envio preservado durante novas rodadas')
    liberar()
    await p.getByRole('tab', { name: 'Evolução' }).click()
    await expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
      timeout: 25000,
    })
    confere(envios === 2 && !falhas, 'novas rodadas reunidas no segundo envio')
    registrar('fila confirmada', { sistema: 'Family', envios, cancelamentos: falhas })
  } catch (e) {
    falhou(e, 'Family', 'realizador')
  } finally {
    liberar()
    await pessoa.contexto.close()
  }
})
