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
  const shift: Record<string, string> = { '^': '~', '`': '´', ':': ';', $: '4' }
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

async function versaoDoSite(p: Page, site: string) {
  const r = await p.goto(site + '/meu-computador')
  const dpl = (await r?.text())?.match(/data-dpl-id="([a-f0-9]{40})"/)?.[1]
  registrar('versão', {
    sistema: site === kids ? 'Kids' : 'Family',
    versao: dpl?.slice(0, 10),
    certa: dpl === 'd45d9e5070fe597242d765b55594f9bf2895926a',
  })
  confere(dpl === 'd45d9e5070fe597242d765b55594f9bf2895926a', 'versão da implantação')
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

async function verificar(p: Page, site: string, faixa: Faixa) {
  const sistema = site === kids ? 'Kids' : 'Family'
  const pequena = faixa === 'faisca' || faixa === 'explorador'
  const botao = (name: string) => p.getByRole('button', { name, exact: true })
  const aba = (name: string) => p.getByRole('tab', { name, exact: true }).click()
  const salvo = () =>
    expect(p.getByText('Histórico guardado na conta.', { exact: true })).toBeVisible({
      timeout: 25000,
    })
  const detalhes = async () => {
    if (pequena && (await botao('Ver tempo e ritmo').isVisible()))
      await botao('Ver tempo e ritmo').click()
    await p.getByLabel('Forma de digitar').selectOption('abnt2')
  }
  async function abrir() {
    await abrirApp(p, faixa)
    await aba('Evolução')
    await salvo()
    await detalhes()
  }
  async function historico() {
    return p.evaluate((faixa) => {
      const chave = Object.keys(localStorage).find((c) => c.startsWith('sz:digitacao:3:'))
      const f = JSON.parse(localStorage.getItem(chave!)!).faixas[faixa]
      return {
        ultimo: f.registros.at(-1),
        recentes: f.registros.slice(-3),
        total: f.referencias.abnt2?.length ?? 0,
        tela: f.referencias.tela?.length ?? 0,
      }
    }, faixa)
  }
  await abrir()
  const inicial = await historico()
  const previstos: number[][] = []
  const concluido = p.locator('.kz-dig:visible .kz-dig-letra[data-estado=feita]')
  const raiz = p.locator('.kz-dig:visible')
  const linhas = p
    .locator('details')
    .filter({ hasText: 'Todas as medições comparáveis' })
    .locator('dd')
  for (const tipo of ['pausa', 'erros', 'limpa']) {
    const pausa = tipo === 'pausa'
    const problema = tipo === 'erros'
    const blocos = faixa === 'faisca' ? 4 : 3
    let alvos = 0,
      acentos = 0,
      tempo = 0,
      intervalo = 0
    const erros: Record<string, number> = {}
    let trocouAcento = false
    await botao('Medir meu ritmo').click()
    for (let i = 0; i < blocos; i++) {
      const frase = (await raiz.locator('.kz-dig-frase').getAttribute('aria-label'))!
      confere(!!frase, 'texto da rodada')
      acentos += (frase.match(/[áéíóúãõâêôàç]/gi) ?? []).length
      alvos += frase.length
      await raiz.focus()
      await p.evaluate(() => {
        const tempos: number[] = []
        ;(window as any).tempos = tempos
        window.addEventListener(
          'keydown',
          (e) => {
            if (e.key.length === 1) tempos.push(performance.now())
          },
          true,
        )
      })
      if (problema && i === 0) {
        teclas('zz')
        erros[frase[0]!] = 2
        await p.keyboard.press('Backspace')
      }
      teclas(frase[0]!)
      await expect(concluido).toHaveCount(1, { timeout: 3500 })
      if (i === 0) {
        if (pausa) {
          await p.waitForTimeout(450)
          await botao('Pausar').click()
          const inicio = await p.evaluate(() => performance.now())
          await p.waitForTimeout(3000)
          intervalo = (await p.evaluate(() => performance.now())) - inicio
          await aba('Treino')
          await botao('Retomar treino').click()
          await raiz.focus()
          await p.waitForTimeout(15100)
        } else await p.waitForTimeout(problema ? 15300 : 16600)
      }
      let resto = frase.slice(1)
      const idx = resto.search(/[áéíóúãõâêôà]/i)
      if (problema && !trocouAcento && idx >= 0) {
        const letra = resto[idx]!
        teclas(resto.slice(0, idx) + letra.normalize('NFD')[0])
        await expect(concluido).toHaveCount(idx + 1, { timeout: 3500 })
        erros[letra] = (erros[letra] ?? 0) + 1
        trocouAcento = true
        resto = resto.slice(idx)
      }
      teclas(resto)
      const avancar = botao(i === blocos - 1 ? 'Terminar treino' : 'Próxima rodada')
      await expect(avancar).toBeVisible({ timeout: 5500 })
      tempo += await p.evaluate(() => {
        const t = (window as any).tempos
        return t.at(-1) - t[0]
      })
      await avancar.click()
    }
    await detalhes()
    await salvo()
    const { ultimo: r, total, tela } = await historico()
    const toques = alvos + Object.values(erros).reduce((a, b) => a + b, 0)
    const primeira = alvos - Object.keys(erros).length
    registrar('ABNT2', {
      sistema,
      faixa,
      tipo,
      alvos,
      acentos,
      toques: r.toques,
      primeira: r.dePrimeira,
      tempo: r.tempoMs,
      decorrido: Math.round(tempo),
      intervalo: Math.round(intervalo),
      interrompida: r.interrompida,
      total,
      erros: Object.values(r.erros),
    })
    expect(r.entrada).toBe('teclado')
    expect(r.referencia).toBe('abnt2')
    expect(r.alvos).toBe(alvos)
    expect(r.dePrimeira).toBe(primeira)
    expect(r.toques).toBe(toques)
    expect(r.interrompida).toBe(pausa)
    expect(Math.abs(tempo - intervalo - r.tempoMs)).toBeLessThan(pausa ? 850 : 350)
    expect(tela).toBe(inicial.tela)
    if (!pausa)
      previstos.push([
        Math.round((toques * 60000) / r.tempoMs),
        Math.round(r.tempoMs / 1000),
        Math.round((100 * primeira) / alvos),
      ])
    expect(total).toBe(Math.min(20, inicial.total + previstos.length))
    expect(r.erros).toEqual(erros)
    if (pausa) {
      expect(r.tempoMs).toBeGreaterThanOrEqual(15000)
      await expect(p.getByText(/Tempo registrado. Para comparar o ritmo/)).toBeVisible()
    }
    if (problema && !pequena) confere(trocouAcento, 'erro de acentuação')
  }
  const dados = await linhas.allTextContents()
  const recentes = (await historico()).recentes
  confere(recentes?.length === 3, 'três medições locais')
  await p.evaluate(() => {
    for (const chave of Object.keys(localStorage)) {
      if (chave.startsWith('sz:digitacao:3:') || chave.endsWith(':digitacao:2'))
        localStorage.removeItem(chave)
    }
  })
  await p.reload()
  await abrir()
  expect((await historico()).recentes).toEqual(recentes)
  expect(await linhas.allTextContents()).toEqual(dados)
  await p.setViewportSize({ width: 320, height: 760 })
  const valores = []
  for (const [nome, titulo] of [
    ['Ritmo', 'Toques por minuto'],
    ['Tempo', 'Tempo de digitação'],
    ['Precisão', 'Acertos de primeira'],
  ]) {
    await botao(nome!).click()
    const grafico = p.locator('svg[aria-label^="' + titulo + ':"]')
    await expect(grafico).toBeVisible()
    const rotulo = await grafico.getAttribute('aria-label')
    const pontos = [...rotulo!.matchAll(/, (\d+)/g)].map((m) => Number(m[1])).slice(-2)
    expect(pontos).toEqual(previstos.map((v) => v[valores.length]))
    valores.push(pontos)
  }
  registrar('gráficos ABNT2', { sistema, faixa, valores })
}
