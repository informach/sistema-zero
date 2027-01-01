import { execFileSync } from 'node:child_process'

// Códigos físicos do X11. A conversão em letra, acento ou tecla morta ocorre no sistema.
function teclas(texto: string) {
  const codigos: number[] = []
  const mapa = new Map<string, number>()
  for (const [inicio, linha] of [
    [10, '1234567890-'],
    [24, 'qwertyuiop´'],
    [38, 'asdfghjklç~'],
    [52, 'zxcvbnm,.;'],
    [65, ' '],
  ] as const) {
    for (const [i, c] of [...linha].entries()) mapa.set(c, inicio + i)
  }
  const acentos: Record<string, string> = {
    '\u0301': '´',
    '\u0303': '~',
    '\u0302': '^',
    '\u0300': '`',
  }
  const shift: Record<string, string> = { '!': '1', '^': '~', '`': '´', ':': ';', $: '4' }
  function apertar(c: string) {
    const codigo = mapa.get(shift[c] ?? c.toLowerCase())
    if (!codigo) throw Error('tecla sem código')
    const maiuscula = !!shift[c] || c !== c.toLowerCase()
    if (maiuscula) codigos.push(50)
    codigos.push(codigo, -codigo)
    if (maiuscula) codigos.push(-50)
  }
  for (const letra of texto) {
    const [base, marca] = letra.normalize('NFD')
    if (marca && acentos[marca]) {
      apertar(acentos[marca])
      apertar(base!)
    } else apertar(letra)
  }
  execFileSync('python3', [
    '-c',
    `
import ctypes as C,sys
x=C.CDLL('libX11.so.6')
t=C.CDLL('libXtst.so.6')
x.XOpenDisplay.restype=C.c_void_p
d=C.c_void_p(x.XOpenDisplay(None))
assert d.value
for code in map(int,sys.argv[1:]):
 t.XTestFakeKeyEvent(d,abs(code),int(code>0),10)
x.XSync(d,0)
x.XCloseDisplay(d)
`,
    ...codigos.map(String),
  ])
}
test('Layout de teclado ABNT2 no Chromium', async ({ page }) => {
  await page.setContent('<main tabindex="0">Teste</main>')
  await page.bringToFront()
  await page.locator('main').click()
  await page.evaluate(() => {
    window.addEventListener('keydown', (e) => {
      document.body.dataset.teclas =
        (document.body.dataset.teclas || '') + e.key + '-' + e.code + ' '
      e.preventDefault()
    })
  })
  teclas('Áãêçà:$')
  await page.waitForTimeout(500)
  const resultado = await page.locator('body').getAttribute('data-teclas')
  console.log('Layout ABNT2', resultado)
  expect(resultado).toContain('Dead-BracketLeft')
  expect(resultado).toContain('Dead-Quote')
  expect(resultado).toContain('ç-Semicolon')
})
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

const revisoes = new Set([
  'd98c45124133085c4f37d5b9f92842fe349c7bef',
  'fb9741a3f12b0a310674015a506b389d18609c97',
])
async function versaoDoSite(p: Page, site: string) {
  const r = await p.goto(site + '/meu-computador')
  const dpl = (await r?.text())?.match(/data-dpl-id="([a-f0-9]{40})"/)?.[1]
  registrar('versão', {
    sistema: site === kids ? 'Kids' : 'Family',
    versao: dpl?.slice(0, 10),
    certa: !!dpl && revisoes.has(dpl),
  })
  confere(!!dpl && revisoes.has(dpl), 'versão da implantação')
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
      await new Promise((r) => setTimeout(r, motivo === 'TOO_MANY_REQUESTS' ? 600_000 : 10_000))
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

async function verificar(p: Page, site: string, faixa: Faixa) {
  const sistema = site === kids ? 'Kids' : 'Family'
  const faisca = faixa === 'faisca'
  const alvos = faisca
    ? ['e']
    : faixa === 'explorador'
      ? ['c', 'u']
      : faixa === 'construtor'
        ? ['J', 'ã', 'á']
        : ['ê', 'ç', 'á']
  const esperadas = faisca ? ['1', 'e'] : alvos
  const btn = (nome: string) => p.getByRole('button', { name: nome, exact: true })
  const aba = (nome: string) => p.getByRole('tab', { name: nome, exact: true }).click()
  let raiz = p.locator('.kz-dig:visible')
  const frase = () => raiz.locator('.kz-dig-frase').getAttribute('aria-label')
  let lista = p.locator('.kz-dig-teclas kbd')
  const salvo = () =>
    expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
      timeout: 25000,
    })
  const dia = () => p.evaluate(() => new Date().toLocaleDateString('sv-SE'))
  const cookiesIniciais = (await p.context().storageState()).cookies
  const segundo = await p
    .context()
    .browser()!
    .newContext({
      storageState: { cookies: cookiesIniciais, origins: [] },
      timezoneId: 'Pacific/Kiritimati',
    })
  try {
    async function evolucao() {
      await aba('Evolução')
      await salvo()
    }
    async function digitar(falhas: string[]) {
      const texto = (await frase())!
      const faltam = new Set(falhas)
      let entrada = ''
      for (const letra of texto) {
        if (faltam.delete(letra)) entrada += 'xx'
        entrada += letra
      }
      confere(!faltam.size, 'alvos da rodada')
      await raiz.focus()
      teclas(entrada)
      await expect(raiz).toHaveAttribute('data-fim', 'true', { timeout: 6000 })
    }
    async function livre() {
      await aba('Livre')
      if ((await raiz.getAttribute('data-fim')) === 'true')
        await btn(faisca ? 'Outra letra' : 'Recomeçar').click()
      if (faisca) {
        for (let i = 0; i < 5 && (await frase()) !== 'e'; i++) await btn('Outra letra').click()
      } else if (faixas.indexOf(faixa) >= 3) {
        await p.getByRole('textbox', { name: 'Seu texto para praticar' }).fill('vê çá')
      }
      await digitar(alvos)
      await evolucao()
    }
    async function numero() {
      await aba('Missões')
      const card = p.locator('.kz-dig-missoes > li').filter({ hasText: 'Conte e toque' })
      if (await card.getByRole('button', { name: 'Ver lições' }).isVisible())
        await card.getByRole('button', { name: 'Ver lições' }).click()
      await card.getByRole('button', { name: /^(Repetir l|L)ição 1$/i }).click()
      await digitar(['1'])
      await evolucao()
    }
    async function checarBlocos() {
      const blocos = faisca
        ? ['ee', '11']
        : [(await lista.allTextContents()).map((t) => t.repeat(2)).join(' ')]
      await btn('Revisar agora').click()
      for (const [i, bloco] of blocos.entries()) {
        expect(await frase()).toBe(bloco)
        if (faisca) {
          const numeros = await raiz.locator('button[data-tecla="1"]').count()
          expect(numeros).toBe(i)
        }
        await digitar([])
        await btn(i === blocos.length - 1 ? 'Terminar treino' : 'Próxima rodada').click()
      }
    }
    const ontem = await dia()
    await abrirApp(p, faixa)
    await evolucao()
    const ja = await lista.allTextContents()
    const completo = esperadas.every((t) => ja.includes(t))
    if (!completo) {
      if (faisca) await numero()
      await livre()
      await livre()
      expect((await lista.allTextContents()).filter((t) => esperadas.includes(t))).toHaveLength(0)
      registrar('mesmo dia', { sistema, faixa, ontem })
      p = await segundo.newPage()
      await p.goto(site + '/meu-computador')
      await abrirApp(p, faixa)
      raiz = p.locator('.kz-dig:visible')
      lista = p.locator('.kz-dig-teclas kbd')
      await evolucao()
      const hoje = await dia()
      expect(hoje).not.toBe(ontem)
      if (faisca) await numero()
      await livre()
      registrar('outro dia', { sistema, faixa, hoje, teclas: await lista.allTextContents() })
    }
    expect((await lista.allTextContents()).sort()).toEqual([...esperadas].sort())
    for (const largura of [1366, 320]) {
      await p.setViewportSize({ width: largura, height: 850 })
      await expect(p.locator('.kz-dig-evolucao').first()).toHaveCSS('display', 'grid')
      await expect(p.locator('.kz-dig-teclas')).toHaveCSS('display', 'flex')
      await expect(lista.first()).toHaveCSS('display', 'grid')
      await expect(lista.first()).toHaveCSS('font-weight', '900')
      await aba('Missões')
      const missoes = p.locator('.kz-dig-missoes').first()
      await expect(missoes).toHaveCSS('display', 'grid')
      const cartas = missoes.locator(':scope > li.kz-carta')
      await expect(cartas).toHaveCount(12)
      await expect(cartas.first()).toHaveCSS('display', 'grid')
      await expect(cartas.first()).not.toHaveCSS('box-shadow', 'none')
      await expect(missoes.locator('.kz-carta--branca')).toHaveCount(0)
      await evolucao()
      registrar('visual', { sistema, faixa, largura, cartoes: 12 })
    }
    await p.setViewportSize({ width: 1366, height: 900 })
    await checarBlocos()
    await salvo()
    const cookies = (await p.context().storageState()).cookies
    const novo = await p
      .context()
      .browser()!
      .newContext({ storageState: { cookies, origins: [] }, timezoneId: 'Pacific/Kiritimati' })
    try {
      const q = await novo.newPage()
      await q.goto(site + '/meu-computador')
      await abrirApp(q, faixa)
      await q.getByRole('tab', { name: 'Evolução' }).click()
      await expect(q.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
        timeout: 25000,
      })
      const remotas = await q.locator('.kz-dig-teclas kbd').allTextContents()
      expect([...remotas].sort()).toEqual([...esperadas].sort())
      await q.getByRole('tab', { name: 'Treino' }).click()
      await q.getByRole('button', { name: /^(Começar treino|Praticar mais)$/ }).click()
      const blocos = faisca ? ['ee', '11'] : [remotas.map((t) => t.repeat(2)).join(' ')]
      for (const bloco of blocos) {
        const teclado = q.locator('.kz-dig:visible')
        await expect(teclado.locator('.kz-dig-frase')).toHaveAttribute('aria-label', bloco)
        await teclado.focus()
        teclas(bloco)
        await q.getByRole('button', { name: 'Próxima rodada' }).click()
      }
      const pratica = await q.locator('.kz-dig-frase:visible').getAttribute('aria-label')
      confere(!!pratica && !blocos.includes(pratica), 'retomada da lição')
      registrar('revisão confirmada', {
        sistema,
        faixa,
        teclas: remotas,
        manual: true,
        novoNavegador: true,
        aquecimento: blocos,
        pratica: true,
      })
    } finally {
      await novo.close()
    }
  } finally {
    await segundo.close()
  }
}
