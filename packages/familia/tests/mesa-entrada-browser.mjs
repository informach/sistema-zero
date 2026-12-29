import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// As telas de entrada da Mesa da família (lote 7), com o CSS e as fontes reais, a 1440 e a 390 px:
// Entrar (com senha e com código por e-mail, "Criar a conta" sempre e, no celular, a ajuda e o
// primeiro acesso à vista), a área fechada, as boas-vindas (os três passos, com e sem "Acompanhar
// uma criança"), o convite antes de entrar (sem nomes) e o aceite com a prévia (uma e duas
// crianças), o bilhete (passo 1 com o código em caixas e passo 2 com o perfil sugerido) e as cenas
// do "Confirme que é você" (`fixtures/mesa-confirmar-cena.tsx`). Letra de no mínimo 15 px, alvos de
// 44 px e a página sem rolagem para o lado. As fotos ficam em `.cache/familia-mesa/entrada/`, ao
// lado das fotos das pranchas abertas no mesmo navegador. `MESA_ENTRADA_SO=convite` passa só as
// cenas cujo nome começa assim.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
const SOFIA = '55555555-aaaa-4555-8555-555555555555'
const TOKEN = 'a'.repeat(43)
const TELAS = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../docs/propostas/familia-mesa-2026-12-15/telas',
)

/** A página não rola para o lado; se rolar, diz quem passou da janela. */
async function semRolagemLateral(page, onde) {
  const { cabe, largura, quem } = await page.evaluate(() => {
    const janela = window.innerWidth
    const quem = []
    for (const el of document.querySelectorAll('body *')) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.right > janela + 1 && quem.length < 5) {
        let pai = el.parentElement
        let rola = false
        while (pai) {
          const style = getComputedStyle(pai)
          if (style.overflowX === 'auto' || style.overflowX === 'scroll') rola = true
          pai = pai.parentElement
        }
        if (!rola)
          quem.push(
            `${el.tagName.toLowerCase()}.${el.className} ${Math.round(rect.right)}`.slice(0, 160),
          )
      }
    }
    return {
      cabe: document.documentElement.scrollWidth <= janela,
      largura: document.documentElement.scrollWidth,
      quem,
    }
  })
  assert.equal(cabe, true, `${onde}: a página rola para o lado (${largura}px): ${quem.join(' | ')}`)
}

/**
 * Nenhum alvo de toque menor que 44 px de altura (botões, links soltos e campos). A caixa de
 * marcar e o rádio valem pelo rótulo inteiro, que é o alvo; o campo do código, pelas caixas.
 */
async function alvosDeToque(page, onde) {
  const pequenos = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        'main button, main a.sz-btn, main a.sz-btn-outline, main a.sz-btn-quiet, main a.sz-link, main summary, main input, main select, main [role="switch"], header.sz-palco a',
      ),
    ]
      .filter((el) => {
        const rect = el.getBoundingClientRect()
        if (!rect.width || el.type === 'hidden') return false
        const alvo =
          el.type === 'checkbox' || el.type === 'radio' ? (el.closest('label') ?? el) : el
        return alvo.getBoundingClientRect().height < 43.5
      })
      .map(
        (el) =>
          `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ''} "${(el.textContent || el.ariaLabel || el.name || '').trim().slice(0, 50)}"`,
      )
      .slice(0, 5),
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra abaixo de 15 px na tela (`body`), fora das peças da moldura que são menores por
 * desenho: `sz-tag`, `sz-kicker` e o título das colunas da `sz-tabela`.
 */
async function letraMinima(page, onde) {
  const pequenas = await page.evaluate(() => {
    const fora = (el) =>
      el.closest(
        '.sz-tag, .sz-kicker, .sz-tabela th, .sr-only, [aria-hidden="true"], nav[aria-label="Navegação principal"], [data-sz-tabs]',
      )
    const achadas = []
    const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const texto = walker.currentNode
      const el = texto.parentElement
      if (!el || !texto.textContent.trim() || fora(el)) continue
      const rect = el.getBoundingClientRect()
      if (!rect.width) continue
      const tamanho = Number.parseFloat(getComputedStyle(el).fontSize)
      if (tamanho < 14.9) achadas.push(`${tamanho}px "${texto.textContent.trim().slice(0, 40)}"`)
    }
    return achadas.slice(0, 5)
  })
  assert.deepEqual(pequenas, [], `${onde}: letra menor que 15 px`)
}

/** O elemento inteiro dentro da janela (o `toBeInViewport({ ratio: 1 })` do e2e). */
async function inteiroNaJanela(page, locator, onde) {
  const caixa = await locator.boundingBox()
  const janela = page.viewportSize()
  assert.ok(caixa, `${onde}: sem caixa`)
  assert.ok(
    caixa.y >= 0 && caixa.y + caixa.height <= janela.height + 0.5,
    `${onde}: fora da janela (${Math.round(caixa.y + caixa.height)} > ${janela.height})`,
  )
}

// ── A API falsa ───────────────────────────────────────────────────────────────────────────────

/** O cenário do aceite: `uma` ou `duas` crianças. */
let cenario = 'uma'
const pedidos = []

async function corpo(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

/** Daqui a dois dias, às 20 h de Brasília (o prazo do convite). */
function prazo() {
  const dia = new Date(Date.now() + 2 * 86_400_000)
  return new Date(
    Date.UTC(dia.getUTCFullYear(), dia.getUTCMonth(), dia.getUTCDate(), 23, 0, 0),
  ).toISOString()
}

async function api(request, url, send) {
  const caminho = url.pathname
  const body = request.method === 'GET' ? null : await corpo(request)
  pedidos.push({ caminho, metodo: request.method, body })
  if (caminho === '/api/familia/pendencias') return send({ count: 0, items: [] })
  if (caminho.includes('unread')) return send({ count: 0 })
  if (caminho === '/api/members/preferences') {
    if (request.method === 'PUT') return send({ ok: true })
    return send({ palette: 'blue', platform: null })
  }
  if (caminho === '/api/familia/guardian-invitations/preview') {
    const theo = {
      invitationId: '22222222-aaaa-4222-8222-222222222222',
      profileId: THEO,
      profileLabel: 'Theo',
      permissions: ['read_progress', 'communicate', 'organize_activities'],
    }
    return send({
      state: 'pending',
      ...theo,
      inviterLabel: 'Mariana Costa',
      expiresAt: prazo(),
      ...(cenario === 'duas'
        ? {
            profiles: [
              theo,
              {
                invitationId: '33333333-aaaa-4333-8333-333333333333',
                profileId: SOFIA,
                profileLabel: 'Sofia',
                permissions: ['read_progress', 'communicate'],
              },
            ],
          }
        : {}),
    })
  }
  if (caminho === '/api/familia/bilhete/conferir')
    return send({
      status: 'ok',
      student: {
        name: 'Theo Almeida Costa',
        className: '3º ano B',
        institutionName: 'Escola Ipê Amarelo',
      },
      expiresAt: '2027-04-02T15:00:00.000Z',
    })
  return send({ error: { code: 'NOT_FOUND' } }, 404)
}

// ── As cenas ──────────────────────────────────────────────────────────────────────────────────

/** `[nome da foto, id da cena, o que esperar, preparo]`. Cena nova: um item aqui e em `CENAS`. */
const CENAS_DA_PROVA = [
  ['login', 'login'],
  ['login-codigo', 'login'],
  ['bloqueado', 'bloqueado'],
  ['boas-vindas', 'boas-vindas'],
  ['boas-vindas-acompanhar', 'boas-vindas-acompanhar'],
  ['convite-publico', 'convite-publico'],
  ['convite-aceite', 'convite-aceite', 'uma'],
  ['convite-aceite-duas', 'convite-aceite', 'duas'],
  ['bilhete', 'bilhete'],
  ['bilhete-passo-2', 'bilhete'],
  ['confirmar-dialogo', 'confirmar-dialogo'],
  ['confirmar-pagina', 'confirmar-pagina'],
]

async function verificar(page, nome, largura, onde) {
  const main = page.locator('main')
  if (nome.startsWith('login')) {
    await page.getByRole('heading', { level: 1, name: 'Bom ver você de novo' }).waitFor()
    await page.getByText('Entre com o seu e-mail. Cada adulto tem a própria conta.').waitFor()
    const criar = page.getByRole('link', { name: 'Criar a conta' })
    assert.equal(await criar.getAttribute('href'), '/criar-conta', `${onde}: "Criar a conta"`)
    assert.equal(
      await page.getByRole('link', { name: 'Veja a ajuda para entrar' }).getAttribute('href'),
      '/ajuda/entrar',
    )
    if (largura === 1440) {
      const coluna = page.getByRole('complementary')
      await coluna.getByText('Continue de onde parou.').waitFor()
      assert.equal(await coluna.getByRole('listitem').count(), 3)
    } else {
      await inteiroNaJanela(
        page,
        page.getByRole('link', { name: 'Veja a ajuda para entrar' }),
        onde,
      )
      await inteiroNaJanela(page, criar, `${onde}, "Criar a conta"`)
      await inteiroNaJanela(page, page.getByRole('button', { name: /Primeiro acesso/ }), onde)
    }
    if (nome === 'login-codigo') {
      await page.getByRole('button', { name: 'Com código por e-mail', exact: true }).click()
      await page.getByRole('button', { name: 'Enviar código' }).waitFor()
      assert.equal(
        await page
          .getByRole('button', { name: 'Com código por e-mail', exact: true })
          .getAttribute('aria-pressed'),
        'true',
      )
    } else {
      await page.getByRole('link', { name: 'Esqueci a senha' }).waitFor()
      await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor()
    }
  }
  if (nome === 'bloqueado') {
    await page
      .getByRole('heading', { level: 1, name: 'A sua área está fechada neste aparelho' })
      .waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Entrar de novo' }).getAttribute('href'),
      '/login',
    )
  }
  if (nome.startsWith('boas-vindas')) {
    await page.getByRole('heading', { level: 1, name: 'Boas-vindas, Mariana!' }).waitFor()
    if (largura >= 640)
      await page.getByText('Suas preferências podem ser alteradas em Conta.').waitFor()
    for (const passo of [
      'Passo 1: Seu nome e seu apelido',
      'Passo 2: Por onde você quer começar?',
      'Passo 3: Leitura e vídeos',
    ])
      await page.getByRole('heading', { level: 2, name: passo }).waitFor()
    await page.getByRole('switch', { name: /Texto maior/ }).waitFor()
    await page
      .getByRole('button', {
        name: nome === 'boas-vindas-acompanhar' ? 'Ir para o cadastro no Kids' : 'Ir para o Início',
      })
      .waitFor()
    const frase = page.getByText(/Na próxima tela, você pode conferir o acesso ao Kids/)
    assert.equal(
      await frase.count(),
      nome === 'boas-vindas-acompanhar' ? 1 : 0,
      `${onde}: a frase de "Acompanhar no Kids"`,
    )
    if (nome === 'boas-vindas' && largura === 1440) {
      // Marcar "Acompanhar" põe a frase do próximo passo; a cor da caixa segue a parte.
      const caixa = page.getByRole('checkbox', { name: /Acompanhar no Kids/ })
      // O cartão inteiro é o rótulo: clica-se nele, como a pessoa faz.
      await page.getByText('Acompanhar no Kids', { exact: true }).click()
      await frase.waitFor()
      assert.equal(await caixa.isChecked(), true)
      await page.getByText('Acompanhar no Kids', { exact: true }).click()
      assert.equal(await frase.count(), 0)
    }
  }
  if (nome === 'convite-publico') {
    await page
      .getByRole('heading', { level: 1, name: 'Convite para acompanhar crianças' })
      .waitFor()
    await page.getByRole('link', { name: 'Continuar com a minha conta' }).waitFor()
    await page.getByRole('link', { name: 'Criar a minha conta' }).waitFor()
    await page.getByRole('heading', { name: 'O que continua só seu' }).waitFor()
    // Antes de entrar, nenhum nome: nem quem convidou, nem as crianças.
    for (const nomeProprio of ['Mariana', 'Theo', 'Sofia'])
      assert.equal(await main.getByText(nomeProprio).count(), 0, `${onde}: ${nomeProprio}`)
    assert.equal(new URL(page.url()).hash, '', `${onde}: o convite sai do endereço`)
  }
  if (nome.startsWith('convite-aceite')) {
    const duas = nome === 'convite-aceite-duas'
    await page
      .getByRole('heading', {
        level: 1,
        name: duas
          ? 'Mariana convidou você para acompanhar Theo e Sofia'
          : 'Mariana convidou você para acompanhar Theo',
      })
      .waitFor()
    await main.getByRole('heading', { name: 'O que você vai poder fazer' }).waitFor()
    await main.getByText('Mariana escolheu isto para você e pode mudar depois.').waitFor()
    await main.getByText('Fica com Mariana').first().waitFor()
    if (duas) await main.getByText('Pode com Theo').waitFor()
    await main.getByText(/Depois disso, Mariana gera outro\./).waitFor()
    const aceitar = main.getByRole('button', { name: 'Aceitar convite' })
    assert.equal(await aceitar.isDisabled(), true, `${onde}: aceitar só depois de conferir`)
    await main.getByRole('heading', { name: 'O que continua só seu' }).waitFor()
    await main.getByText('Mariana não vê os seus cursos', { exact: false }).waitFor()
  }
  if (nome === 'bilhete') {
    await page.getByRole('heading', { level: 1, name: 'Bilhete da escola' }).waitFor()
    await page.getByText('Passo 1 de 2').waitFor()
    const codigo = page.getByLabel('Código (8 letras e números)')
    assert.equal(await codigo.getAttribute('maxlength'), '8')
    assert.equal(await codigo.getAttribute('autocomplete'), 'off')
    // Colar com o traço cabe nas oito caixas.
    await codigo.focus()
    await page.evaluate(() => {
      const campo = document.getElementById('bilhete-codigo')
      const dados = new DataTransfer()
      dados.setData('text/plain', 'k7p2-m9x4')
      campo.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dados, bubbles: true }))
    })
    await page.waitForFunction(
      () => document.getElementById('bilhete-codigo')?.value === 'K7P2M9X4',
    )
    await page.getByLabel('Data de nascimento da criança').fill('12032018')
    await page.getByText('Serve só para conferir que o bilhete é desta criança.').waitFor()
    await page.getByRole('heading', { name: 'Com o primeiro acesso, você' }).waitFor()
    await page.getByRole('link', { name: 'Voltar para a Conta' }).waitFor()
    await codigo.blur()
  }
  if (nome === 'bilhete-passo-2') {
    await page.getByLabel('Código (8 letras e números)').fill('K7P2M9X4')
    await page.getByLabel('Data de nascimento da criança').fill('12032018')
    await page.getByRole('button', { name: 'Conferir o bilhete' }).click()
    await page.getByRole('heading', { level: 1, name: 'Bilhete de Theo Almeida Costa' }).waitFor()
    await page.getByText('Passo 2 de 2').waitFor()
    const sugerido = page.getByRole('radio', { name: /Usar o perfil de casa de Raio Azul/ })
    assert.equal(await sugerido.isChecked(), true, `${onde}: o perfil sugerido já marcado`)
    await page.getByText('Sugerido', { exact: true }).waitFor()
    await page.getByRole('radio', { name: /Continuar com o perfil da escola/ }).waitFor()
    await page.locator('summary', { hasText: 'Ver o que muda' }).click()
    await page.getByRole('heading', { name: 'O que acontece' }).waitFor()
    await page.getByRole('button', { name: 'Continuar com Raio Azul' }).waitFor()
    const conferido = pedidos.findLast((p) => p.caminho === '/api/familia/bilhete/conferir')
    assert.deepEqual(conferido.body, { code: 'K7P2-M9X4', birthDate: '2018-03-12' })
  }
  if (nome.startsWith('confirmar'))
    await page
      .getByRole('heading', { name: /Confirme que é você/ })
      .first()
      .waitFor()
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-entrada-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'entrada',
    sessionId: MARIANA,
    api,
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    const so = process.env.MESA_ENTRADA_SO
    for (const [nome, id, qual] of CENAS_DA_PROVA) {
      if (so && !nome.startsWith(so)) continue
      for (const largura of [1440, 390]) {
        if (qual) cenario = qual
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        // Mudar só o fragmento não recarrega a página: passa antes por uma página em branco.
        await page.goto('about:blank')
        // O aceite lê o convite guardado nesta aba pela entrada pública.
        if (id === 'convite-aceite') {
          await page.goto(`${origin}/cena/convite-publico#token=${TOKEN}`)
          await page.getByRole('link', { name: 'Continuar com a minha conta' }).waitFor()
          await page.goto('about:blank')
        }
        await page.goto(`${origin}/cena/${id}${id === 'convite-publico' ? `#token=${TOKEN}` : ''}`)
        if (!fontes) {
          await page.locator('h1').first().waitFor()
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        await verificar(page, nome, largura, onde)
        if (largura === 390) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        await page.evaluate(() => {
          if (
            document.activeElement instanceof HTMLElement &&
            !document.activeElement.closest('[role="dialog"], dialog')
          )
            document.activeElement.blur()
          window.scrollTo(0, 0)
        })
        await page.screenshot({
          path: join(artifacts, `${nome}-${largura}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
    }

    // As pranchas abertas no mesmo navegador, para olhar lado a lado (numa aba à parte: os scripts
    // do canvas não rodam fora dele e não contam como erro da tela).
    const prancha = await page.context().newPage()
    for (const nome of ['Login', 'BoasVindas', 'ConviteResponsavel', 'Bilhete', 'Confirmar']) {
      await prancha.setViewportSize({ width: 1440, height: 1000 })
      await prancha.goto(pathToFileURL(join(TELAS, `${nome}.dc.html`)).href, {
        waitUntil: 'domcontentloaded',
      })
      await prancha.waitForTimeout(300)
      await prancha.screenshot({ path: join(artifacts, `prancha-${nome}.png`), fullPage: true })
    }
    await prancha.close()
  },
)
console.log('mesa-entrada: ok')
