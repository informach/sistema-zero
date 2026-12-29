import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Os estados da Mesa da família (lote 7, prancha `Estados`), com o CSS e as fontes reais, a 1440 e
// a 390 px: carregando (as três formas, com o pulso só sem "Menos movimento"), vazio com caminho,
// falha parcial ao lado do "Sem limite" lido (o `ChildLimits` de verdade: a falha não vira zero nem
// "sem limite"), recurso fechado (o `ToolNotice` com o preço do Core), "Salvo, com Desfazer" (o
// aviso some em 8 s, para com o foco nele, o Tab alcança o Desfazer e desfazer grava de novo pela
// mesma rota e devolve o foco), sucesso calmo (o foco vai ao título), a faixa da equipe nos dois
// modos e as páginas 404 e de erro. Letra de no mínimo 15 px, alvos de 44 px e a página sem rolagem
// para o lado. As fotos ficam em `.cache/familia-mesa/estados/`, ao lado da foto da prancha.
const MARIANA = '66666666-aaaa-4666-8666-666666666666'
const THEO = '44444444-aaaa-4444-8444-444444444444'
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
 * Nenhum alvo de toque menor que 44 px de altura (botões e links que são botões). O interruptor
 * `sz-switch` é peça da moldura (lote 1), com o tamanho da prancha: fica de fora, como as chaves
 * da página da criança na prova dela.
 */
async function alvosDeToque(page, onde, escopo = 'main') {
  const pequenos = await page.evaluate(
    (escopo) =>
      [
        ...document.querySelectorAll(
          ['button', 'a.sz-btn', 'a.sz-btn-outline', 'a.sz-btn-quiet', 'input', 'select']
            .map((alvo) => `${escopo} ${alvo}`)
            .join(', '),
        ),
      ]
        .filter((el) => {
          const rect = el.getBoundingClientRect()
          if (!rect.width || el.type === 'hidden' || el.matches('.sz-switch')) return false
          const alvo =
            el.type === 'checkbox' || el.type === 'radio' ? (el.closest('label') ?? el) : el
          return alvo.getBoundingClientRect().height < 43.5
        })
        .map(
          (el) =>
            `${el.tagName.toLowerCase()}${el.type ? `[${el.type}]` : ''} "${(el.textContent || el.ariaLabel || el.name || '').trim()}"`,
        )
        .slice(0, 5),
    escopo,
  )
  assert.deepEqual(pequenos, [], `${onde}: alvos de toque menores que 44 px`)
}

/**
 * Nenhuma letra abaixo de 15 px, fora das peças da moldura que são menores por desenho
 * (`sz-tag`, `sz-kicker` e o título das colunas da `sz-tabela`).
 */
async function letraMinima(page, onde, escopo = 'main') {
  const pequenas = await page.evaluate((escopo) => {
    const fora = (el) =>
      el.closest('.sz-tag, .sz-kicker, .sz-tabela th, .sr-only, [aria-hidden="true"]')
    const achadas = []
    for (const raiz of document.querySelectorAll(escopo)) {
      const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const texto = walker.currentNode
        const el = texto.parentElement
        if (!el || !texto.textContent.trim() || fora(el)) continue
        if (!el.getBoundingClientRect().width) continue
        const tamanho = Number.parseFloat(getComputedStyle(el).fontSize)
        if (tamanho < 14.9) achadas.push(`${tamanho}px "${texto.textContent.trim().slice(0, 40)}"`)
      }
    }
    return achadas.slice(0, 5)
  }, escopo)
  assert.deepEqual(pequenas, [], `${onde}: letra menor que 15 px`)
}

/** O nome da animação dos blocos do esqueleto (`none` = parado). */
const animacaoDosBlocos = (page) =>
  page.evaluate(() => [
    ...new Set(
      [...document.querySelectorAll('[data-sz-bloco]')].map(
        (el) => getComputedStyle(el).animationName,
      ),
    ),
  ])

/** A cor de fundo da faixa, a cor que o token dá e o contraste do texto sobre ela. */
const coresDaFaixa = (page, token) =>
  page.evaluate((token) => {
    const faixa = document.querySelector('[data-sz-faixa-equipe]')
    const prova = document.createElement('span')
    prova.style.background = `var(${token})`
    document.body.append(prova)
    const esperado = getComputedStyle(prova).backgroundColor
    prova.remove()
    const rgb = (cor) =>
      cor
        .match(/[\d.]+/g)
        .slice(0, 3)
        .map(Number)
    const lum = ([r, g, b]) => {
      const c = [r, g, b].map((v) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    }
    const fundo = getComputedStyle(faixa).backgroundColor
    const texto = getComputedStyle(faixa).color
    const [a, b] = [lum(rgb(fundo)), lum(rgb(texto))].sort((x, y) => y - x)
    return {
      fundo,
      esperado,
      contraste: (a + 0.05) / (b + 0.05),
      topo: faixa.getBoundingClientRect().top,
    }
  }, token)

// ── A API falsa ───────────────────────────────────────────────────────────────────────────────

/** O limite guardado do Theo (o PUT muda, cada abertura de `/limites` volta a `null`). */
let limite = null
/** O tempo de hoje: não vem até a prova pedir (`usoVolta`). */
let usoVolta = false
const gravacoes = []

async function corpo(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}

function controles() {
  return {
    // O `DEFAULT_PARENT_CONTROLS` do Core, com o limite de agora.
    controls: {
      aiChat: true,
      streak: true,
      clube: true,
      ranking: null,
      dailyLimitMinutes: limite,
      limitWarning: true,
      shareJourneyCompletionsWithSchool: false,
      liveVoice: true,
      liveChat: true,
      recordedVoices: false,
      multiplayerParticipate: false,
      multiplayerHost: false,
    },
    rankingDefault: true,
    zappyInTools: true,
    school: null,
  }
}

async function api(request, url, send) {
  const caminho = url.pathname
  if (caminho === '/api/familia/pendencias') return send({ count: 3, items: [] })
  if (caminho.includes('unread')) return send({ count: 1 })
  if (caminho === `/api/familia/children/${THEO}/controls`) {
    if (request.method === 'PUT') {
      const patch = await corpo(request)
      gravacoes.push(patch)
      if ('dailyLimitMinutes' in patch) limite = patch.dailyLimitMinutes
    }
    return send(controles())
  }
  if (caminho === `/api/familia/children/${THEO}/usage`) {
    if (!usoVolta) return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
    return send({
      usage: { todaySeconds: 54 * 60, days: [], weekSeconds: 54 * 60, activeDays: 1 },
    })
  }
  return send({ error: { code: 'NOT_FOUND' } }, 404)
}

// ── As telas ──────────────────────────────────────────────────────────────────────────────────

const TELAS_DA_PROVA = [
  ['carregando', '/carregando', 'Carregando'],
  ['vazio', '/vazio', 'Recados'],
  ['limites', '/limites', 'Limites de Theo'],
  ['fechado', '/fechado', 'Pinta'],
  ['sucesso', '/sucesso', 'Aparelhos de Theo'],
  ['faixa-olhar', '/faixa?modo=readonly', 'Início'],
  ['faixa-mudar', '/faixa?modo=write', 'Início'],
  ['404', '/404', 'Esta página saiu do mapa.'],
  ['erro', '/erro', 'Esta página tropeçou.'],
]

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/mesa-estados-browser.tsx',
    cache: 'familia-mesa',
    artifacts: 'estados',
    sessionId: MARIANA,
    api,
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    let fontes = false
    const so = process.env.MESA_ESTADOS_SO
    const foto = (nome) => page.screenshot({ path: join(artifacts, `${nome}.png`), fullPage: true })
    for (const [nome, caminho, titulo] of TELAS_DA_PROVA) {
      if (so && !nome.startsWith(so)) continue
      for (const largura of [1440, 390]) {
        limite = null
        usoVolta = false
        await page.setViewportSize({ width: largura, height: largura === 390 ? 844 : 1000 })
        await page.goto(`${origin}${caminho}`)
        await page.getByRole('heading', { level: 1, name: titulo, exact: true }).waitFor()
        if (!fontes) {
          await assertFonts()
          fontes = true
        }
        const onde = `${nome} a ${largura}`
        const main = page.locator('main')

        if (nome === 'carregando') {
          assert.equal(await main.locator('[aria-busy="true"]').count(), 3)
          await main.getByRole('status').filter({ hasText: 'Abrindo os recados…' }).waitFor()
          // O contexto da prova pede menos movimento ao aparelho: os blocos ficam parados.
          assert.deepEqual(
            await animacaoDosBlocos(page),
            ['none'],
            `${onde}: pulso com menos movimento`,
          )
          await page.emulateMedia({ reducedMotion: 'no-preference' })
          try {
            assert.deepEqual(await animacaoDosBlocos(page), ['pulse'], `${onde}: sem o pulso`)
            // "Menos movimento" da conta (`html[data-sz-reduced-motion]`) também para o pulso.
            await page.evaluate(() => {
              document.documentElement.dataset.szReducedMotion = ''
            })
            assert.deepEqual(
              await animacaoDosBlocos(page),
              ['none'],
              `${onde}: pulso com o "Menos movimento" da conta`,
            )
            await page.evaluate(() => {
              delete document.documentElement.dataset.szReducedMotion
            })
          } finally {
            await page.emulateMedia({ reducedMotion: 'reduce' })
          }
        }

        if (nome === 'vazio') {
          await main.getByRole('heading', { level: 2, name: 'Ainda não há recados.' }).waitFor()
          assert.equal(
            await main
              .getByRole('link', { name: 'Mandar uma dúvida para a equipe' })
              .getAttribute('href'),
            '/ajuda#falar',
          )
        }

        if (nome === 'limites') {
          // O limite lido é "Sem limite"; o tempo de hoje que não veio diz que não veio.
          const semLimite = main.getByRole('button', { name: 'Sem limite', exact: true })
          assert.equal(await semLimite.getAttribute('aria-pressed'), 'true')
          // O botão aceso se vê (a `--parte` da página da criança), diferente dos outros.
          const fundos = await main
            .getByRole('group', { name: 'Limite por dia' })
            .locator('button')
            .evaluateAll((botoes) => botoes.map((b) => getComputedStyle(b).backgroundColor))
          assert.equal(new Set(fundos).size, 2, `${onde}: o limite aceso não aparece (${fundos})`)
          await main.getByText('Não deu para ler o tempo de hoje agora.').waitFor()
          await main.getByText('O limite continua valendo.').waitFor()
          assert.equal(await main.getByText(/Hoje 0|0 min hoje/).count(), 0)
          await alvosDeToque(page, onde)
          await letraMinima(page, onde)
          if (largura === 390) await semRolagemLateral(page, onde)
          await page.evaluate(() => window.scrollTo(0, 0))
          await foto(`falha-parcial-${largura}`)

          if (largura === 390) {
            // "Tentar de novo" relê só o que faltou.
            usoVolta = true
            await main.getByRole('button', { name: 'Tentar de novo' }).first().click()
            await main.getByText('Hoje 54 min', { exact: false }).waitFor()
            assert.equal(await main.getByText('Não deu para ler o tempo de hoje agora.').count(), 0)
          }

          // "Salvo, com Desfazer".
          const umaHora = main.getByRole('button', { name: '1 h', exact: true })
          await umaHora.click()
          const aviso = main.getByText('Limite de Theo salvo: 1 h por dia.')
          await aviso.waitFor()
          assert.deepEqual(gravacoes.at(-1), { dailyLimitMinutes: 60 })
          const desfazer = main.getByRole('button', { name: 'Desfazer', exact: true })
          await desfazer.waitFor()
          await alvosDeToque(page, `${onde} com o aviso`)
          await letraMinima(page, `${onde} com o aviso`)
          if (largura === 390) await semRolagemLateral(page, `${onde} com o aviso`)
          await desfazer.scrollIntoViewIfNeeded()
          await page.screenshot({ path: join(artifacts, `salvo-${largura}.png`) })

          if (largura === 1440) {
            // O Tab alcança o Desfazer sem o aviso sumir no caminho, e o foco nele para o prazo.
            let chegou = false
            for (let i = 0; i < 30 && !chegou; i++) {
              await page.keyboard.press('Tab')
              chegou = await page.evaluate(
                () => document.activeElement?.textContent?.trim() === 'Desfazer',
              )
            }
            assert.equal(chegou, true, `${onde}: o Tab não chegou ao Desfazer`)
            await page.waitForTimeout(9000)
            assert.equal(await aviso.count(), 1, `${onde}: o aviso sumiu com o foco nele`)
            // Desfazer grava de novo pela mesma rota e devolve o foco a quem mudou.
            await page.keyboard.press('Enter')
            await aviso.waitFor({ state: 'detached' })
            assert.deepEqual(gravacoes.at(-1), { dailyLimitMinutes: null })
            assert.equal(await semLimite.getAttribute('aria-pressed'), 'true')
            // O aviso pode sair do DOM um quadro antes de o botão ser reabilitado.
            // Aguarda o próprio controle receber o foco, sem movê-lo pelo teste.
            await umaHora.and(page.locator(':focus')).waitFor({ timeout: 2_000 })
            assert.equal(
              await page.evaluate(() => document.activeElement?.textContent?.trim()),
              '1 h',
              `${onde}: o foco não voltou ao botão que mudou`,
            )
          } else {
            // Sem ninguém nele, o aviso sai sozinho em 8 s.
            await page.evaluate(() => {
              if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
            })
            await page.mouse.move(0, 0)
            const antes = Date.now()
            await aviso.waitFor({ state: 'detached', timeout: 12000 })
            const durou = Date.now() - antes
            assert.ok(durou > 6000, `${onde}: o aviso saiu cedo demais (${durou} ms)`)
            assert.equal(limite, 60, `${onde}: o limite novo continua salvo`)
          }
          continue
        }

        if (nome === 'fechado') {
          await main
            .getByRole('heading', {
              level: 2,
              name: 'Crie seus próprios projetos com a assinatura',
            })
            .waitFor()
          await main.getByText(/R\$\s297 por mês/).waitFor()
          assert.match(
            await main.getByRole('link', { name: 'Ver o pacote' }).getAttribute('href'),
            /^\/pacote\?/,
          )
          assert.equal(
            await main.getByRole('link', { name: 'Voltar para Criar' }).getAttribute('href'),
            '/criar',
          )
          assert.doesNotMatch(await main.innerText(), /\bpais\b|\bIA\b|—/)
        }

        if (nome === 'sucesso') {
          const titulo = main.getByRole('heading', { level: 2, name: 'Acesso preparado' })
          await titulo.waitFor()
          assert.equal(
            await page.evaluate(() => document.activeElement?.textContent?.trim()),
            'Acesso preparado',
            `${onde}: o foco não foi ao título`,
          )
          await main
            .getByText(/Tablet da sala já pode abrir o Kids de Theo até 15 de mar\. de 2027\./)
            .waitFor()
          await page.evaluate(() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          })
        }

        if (nome.startsWith('faixa')) {
          const olhar = nome === 'faixa-olhar'
          const faixa = page.locator(`[data-sz-faixa-equipe="${olhar ? 'olhar' : 'mudar'}"]`)
          await faixa.waitFor()
          if (olhar) {
            await faixa.getByText('Você está vendo a área de Mariana só para olhar.').waitFor()
            await faixa.getByText('Nada muda sem Mariana.').waitFor()
            await faixa.getByRole('button', { name: 'Ativar edição' }).waitFor()
          } else {
            assert.match(
              await faixa.innerText(),
              /Você pode fazer mudanças agora, como Mariana autorizou\./,
            )
            await faixa.getByRole('button', { name: 'Desativar edição' }).waitFor()
          }
          await faixa.getByRole('button', { name: 'Encerrar' }).waitFor()
          const cores = await coresDaFaixa(page, olhar ? '--atencao-suave' : '--erro')
          assert.equal(cores.fundo, cores.esperado, `${onde}: a cor da faixa`)
          assert.ok(cores.contraste >= 4.5, `${onde}: contraste ${cores.contraste.toFixed(2)}`)
          assert.ok(cores.topo < 80, `${onde}: a faixa não está no alto (${cores.topo} px)`)
          await alvosDeToque(page, onde, '[data-sz-faixa-equipe]')
          await letraMinima(page, onde, '[data-sz-faixa-equipe]')
        }

        if (nome === '404') {
          assert.equal(
            await main.getByRole('link', { name: 'Ir para o Início' }).getAttribute('href'),
            '/',
          )
          assert.equal(await main.getByRole('link').count(), 1)
          assert.equal(await main.getByRole('button').count(), 0)
          await page.getByRole('link', { name: 'Sistema Zero Família: ir para o início' }).waitFor()
        }

        if (nome === 'erro') {
          await main
            .getByText('Não foi nada que você fez. Tente de novo em alguns segundos.')
            .waitFor()
          await main.getByRole('button', { name: 'Tentar de novo' }).click()
          assert.equal(await page.evaluate(() => window.__tentativas), 1)
          await page.evaluate(() => {
            if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
          })
        }

        if (largura === 390) await semRolagemLateral(page, onde)
        await alvosDeToque(page, onde)
        await letraMinima(page, onde)
        await page.evaluate(() => window.scrollTo(0, 0))
        await foto(`${nome}-${largura}`)
      }
    }

    // A prancha aberta no mesmo navegador, para olhar lado a lado.
    const prancha = await page.context().newPage()
    await prancha.setViewportSize({ width: 1440, height: 1000 })
    await prancha.goto(pathToFileURL(join(TELAS, 'Estados.dc.html')).href, {
      waitUntil: 'domcontentloaded',
    })
    await prancha.waitForTimeout(300)
    await prancha.screenshot({ path: join(artifacts, 'prancha-Estados.png'), fullPage: true })
    await prancha.close()
  },
)
console.log('mesa-estados: ok')
