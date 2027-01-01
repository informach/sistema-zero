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
    certa: !!dpl,
  })
  confere(!!dpl, 'versão da implantação')
}

async function abrirApp(p: Page, faixa: Faixa) {
  await p.locator('button').filter({ hasText: 'Digitação' }).first().click()
  await expect(p.getByRole('heading', { name: 'Treino de hoje' })).toBeVisible({ timeout: 14000 })
  await expect(p.locator('.kz-pagina-do-pc')).toHaveAttribute('data-band', faixa)
  for (const nome of ['Treino', 'Missões', 'Evolução', 'Livre'])
    await expect(p.getByRole('tab', { name: nome })).toBeVisible()
}

let tokenEquipe: { token: string; desde: number } | null = null
async function entraKids(browser: Browser, faixa: Faixa) {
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
      await verificar(pessoa.page, kids, faixa)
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
    await verificar(pessoa.page, familia, 'realizador')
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
async function verificar(p: Page, site: string, faixa: Faixa) {
  const sistema = site === kids ? 'Kids' : 'Family'
  const pequena = faixa === 'faisca' || faixa === 'explorador'
  const botao = (name: string) => p.getByRole('button', { name, exact: true })
  async function detalhes() {
    if (pequena && (await botao('Ver tempo e ritmo').isVisible()))
      await botao('Ver tempo e ritmo').click()
    await p.getByLabel('Forma de digitar').selectOption('tela')
  }
  const salvo = () =>
    expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
      timeout: 25000,
    })
  async function abrir() {
    await abrirApp(p, faixa)
    await p.getByRole('tab', { name: 'Evolução' }).click()
    await salvo()
    await detalhes()
  }
  await abrir()
  const linhas = p
    .locator('details')
    .filter({ hasText: 'Todas as medições comparáveis' })
    .locator('dd')
  const antes = await linhas.count()
  for (let n = 0; n < 2; n++) {
    await botao('Medir meu ritmo').click()
    const total = faixa === 'faisca' ? 4 : 3
    for (let i = 0; i < total; i++) {
      await medidaNaTela(p, i === 0)
      await botao(i === total - 1 ? 'Terminar treino' : 'Próxima rodada').click()
    }
    await expect(
      p.getByText('Medição guardada. Você pode comparar as amostras em Evolução.'),
    ).toBeVisible()
    await detalhes()
    await salvo()
  }
  await expect(linhas).toHaveCount(Math.min(20, antes + 2))
  const dados = await linhas.allTextContents()
  await p.reload()
  await abrir()
  await expect(linhas).toHaveCount(dados.length)
  expect(await linhas.allTextContents()).toEqual(dados)
  await p.setViewportSize({ width: 320, height: 760 })
  const valores = []
  for (const [nome, titulo] of [
    ['Ritmo', 'Toques por minuto'],
    ['Tempo', 'Tempo de digitação'],
    ['Precisão', 'Acertos de primeira'],
  ]) {
    await botao(nome).click()
    const grafico = p.locator('svg[aria-label^="' + titulo + ':"]')
    await expect(grafico).toBeVisible()
    const barras = grafico.locator('rect')
    await expect(barras).toHaveCount(Math.min(5, dados.length))
    const rotulo = await grafico.getAttribute('aria-label')
    confere(rotulo?.includes('Começo, ') && rotulo?.includes('Atual, '), 'rótulos')
    const pontos = [...rotulo!.matchAll(/, (\d+)/g)].map((m) => Number(m[1]))
    const exibidos = dados.length > 5 ? [dados[0], ...dados.slice(-4)] : dados
    const esperados = exibidos.map((linha) => {
      const m = linha.match(
        /(\d+) toques por minuto · (?:(\d+) min )?(\d+) s · (\d+) de (\d+) de primeira/,
      )
      confere(m, 'medição')
      return nome === 'Ritmo'
        ? Number(m![1])
        : nome === 'Tempo'
          ? 60 * Number(m![2] || 0) + Number(m![3])
          : Math.round((100 * Number(m![4])) / Number(m![5]))
    })
    expect(pontos).toEqual(esperados)
    confere(
      await barras.evaluateAll((xs) =>
        xs.every((x) => {
          const b = x.getBoundingClientRect()
          return b.width > 0 && b.height > 0 && b.left >= -1 && b.right <= innerWidth + 1
        }),
      ),
      'barras visíveis',
    )
    valores.push(pontos.slice(-2))
  }
  await botao('Desde o começo').click()
  await expect(p.getByText('Primeiro treino registrado', { exact: true })).toBeVisible()
  if (faixa === 'inventor') {
    await expect(p.getByText(/04\/05\/2021 na faixa Faísca/)).toBeVisible()
    const grafico = p.locator('svg[aria-label^="Dias de prática por faixa:"]')
    await expect(grafico).toHaveAttribute('aria-label', /Faísca, [1-9].*Inventor, [1-9]/)
    for (const f of ['Faísca', 'Inventor']) {
      await botao(f).click()
      await expect(p.locator('p[aria-live="polite"]').filter({ hasText: f }).first()).toBeVisible()
    }
    registrar('histórico entre faixas', {
      inicio: 'Faísca',
      atual: 'Inventor',
      data: true,
      grafico: true,
    })
  }
  registrar('gráficos verificados', { sistema, faixa, antes, depois: dados.length, valores })
}
