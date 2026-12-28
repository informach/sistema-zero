import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { json } from 'node:stream/consumers'

const { data, css, js } = await json(process.stdin)
const { chromium } = createRequire(resolve('packages/multiplayer-sim/package.json'))(
  'playwright-core',
)
const narrow = process.argv.includes('--estreito')
const b = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const pg = await b.newPage({
    viewport: narrow ? { width: 360, height: 750 } : { width: 920, height: 910 },
  })
  pg.setDefaultTimeout(6500)
  const errors = []
  pg.on('pageerror', (e) => {
    errors.push(e.message)
    console.error('error', e.message.slice(0, 120))
  })
  await pg.route('**/*', (route) => route.abort())
  await pg.setContent(
    '<main data-age-band="construtor" style="width:760px;margin:auto;padding:10px;color:#18336b"><section id="game"></section></main>',
  )
  if (narrow)
    await pg.locator('main').evaluate((x) => {
      x.style.width = '100%'
    })
  await pg.addStyleTag({ content: css })
  await pg.addScriptTag({ type: 'module', content: js })
  await pg.waitForFunction(() => typeof window.show === 'function')

  const show = async (id, resume) => {
    const { config, prompt } = data.find((a) => a.config.id === id)
    await pg.evaluate((p) => window.show(p), { config, prompt, resume })
    await pg.locator(`[data-mission="${id}"]`).waitFor()
    await pg
      .locator('.sv-guide strong')
      .getByText(prompt, { exact: true })
      .or(pg.locator('.sv-guide strong').filter({ hasText: prompt }))
      .first()
      .waitFor()
  }
  const states = []
  const click = (name, scope = pg) => scope.getByRole('button', { name, exact: true }).click()
  const shortcut = (app) => click(`Ir para ${app}`)
  const play = () => pg.evaluate(() => window.state)
  const tip = () => pg.locator('.sv-tip').textContent()
  const active = pg.locator('.sv-window:visible').last()

  await show('ct-0-8-1')
  await shortcut('Arquivos')
  await click('Nuvem', active)
  await click('Mapa de hoje', active)
  await pg.keyboard.press('Control+c')
  await click('Este PC', active)
  await pg.keyboard.press('Control+v')
  await shortcut('Ajustes')
  await click('Desligada', active)
  const saved = await play()
  await click('Recomeçar')
  await pg.waitForFunction(() => !window.state.play.steps.length)
  assert.equal(await pg.locator('.sv-window').count(), 0)
  await show('ct-0-8-2')
  await shortcut('Desenho')
  await click('Ponto 2')
  await click('Ponto 3')
  await click('Desfazer', pg.locator('.sv-task'))
  assert.deepEqual((await play()).play.steps, [['traco', '011']])
  await pg.getByRole('button', { name: 'Ponto 2', exact: true }).focus()
  await pg.keyboard.press('ArrowDown')
  await pg.keyboard.press('Enter')
  assert.deepEqual((await play()).play.steps.at(-1), ['traco', '091'])
  await pg.keyboard.press('Tab')
  assert.equal(await pg.locator('.sv-pixels button:focus').count(), 0)
  await show('ct-0-8-1', saved)
  await shortcut('Arquivos')
  await click('Mapa de hoje', active)
  await click('Abrir Mapa de hoje', active)
  assert.equal((await play()).play.steps.at(-1)[0], 'abrir')

  await show('ct-0-10-1')
  await shortcut('Navegador')
  const search = pg.getByLabel('Pesquisar', { exact: true })
  for (const word of ['pônte', 'zzzzzz']) {
    await search.fill(word)
    await search.press('Enter')
  }
  assert.equal(await pg.locator('.sv-result').count(), 0)
  await click('Voltar', active)
  await pg.locator('.sv-result').first().waitFor()
  assert.equal(await search.inputValue(), 'pônte')
  await click('Avançar', active)
  assert.equal(await search.inputValue(), 'zzzzzz')

  await show('ct-0-11-1')
  await shortcut('Mensagens')
  await click('Enviar', active)
  assert.match(await pg.locator('.sv-feedback').textContent(), /recado/)
  await pg.getByPlaceholder('Escreva só sobre a missão').fill('Olá, equipe!')
  await click('Enviar', active)
  assert.match(await pg.locator('.sv-feedback').textContent(), /Anexar/)
  await show('lab-1-0-0-0')
  await shortcut('Laboratório')
  await click('Canteiro 4 por 3')
  assert.match(await tip(), /largura/)
  await pg.keyboard.press('ArrowLeft')
  await pg.keyboard.press('ArrowUp')
  await pg.keyboard.press('Space')
  assert.match(await tip(), /responda/)
  await pg.keyboard.press('Control+z')
  assert.equal(await pg.locator('.sv-grid button[data-on="true"]').count(), 12)
  assert.match(await tip(), /largura/)
  await click('Canteiro 3 por 2')
  assert.match(await tip(), /responda/)
  await click('Responder')
  assert.equal(await pg.locator('.sv-fields button:focus').count(), 1)
  console.error('Atalhos, retomada, desenho, busca, recado, malha e foco conferidos.')

  for (const a of data) {
    const c = a.config,
      sol = a.solution
    console.error('Testando', c.id)
    await show(c.id)
    await pg.waitForFunction((id) => window.state.play.id === id, c.id)
    const btn = (text) =>
      pg
        .locator('.sv-window:visible')
        .last()
        .getByRole('button', { name: text, exact: true })
        .first()
        .click({ timeout: 5000 })
    const open = async (name) => {
      if (await pg.locator('.sv-layer:visible').count()) await btn('Minimizar')
      await pg.locator('.sv-icons').getByRole('button', { name, exact: true }).click()
    }
    const fill = (name, value) =>
      pg.locator('.sv-window:visible').last().getByLabel(name, { exact: true }).fill(value)
    const source = (id) => c.files.find((x) => x.id === id)?.name
    let app = ''
    for (const [k, value] of sol.example) {
      const use = async (name) => {
        if (name !== app) {
          await open(name)
          app = name
        }
      }
      if (k.startsWith('campo:')) {
        await pg
          .locator('.sv-fields')
          .getByRole('button', { name: value, exact: true })
          .first()
          .click()
        continue
      }
      if (k === 'busca') {
        await use('Navegador')
        await fill('Pesquisar', value)
        await btn('Buscar')
      } else if (k === 'pagina') {
        if (await pg.locator('.sv-window:visible article').count()) await btn('Voltar')
        await pg
          .locator('.sv-result')
          .filter({ hasText: c.pages.find((p) => p.id === value).author })
          .first()
          .click()
      } else if (k === 'citar') await btn('Citar fonte')
      else if (k === 'net') {
        await use('Ajustes')
        await btn('Desligada')
      } else if (k === 'saida') {
        await use('Ajustes')
        await btn(value)
      } else if (k.startsWith('acesso:')) {
        await use('Arquivos')
        await btn('Nuvem')
        await btn('Mapa')
        await pg.getByRole('combobox').selectOption(value)
      } else if (k === 'nova:pc') {
        await use('Arquivos')
        await btn('Pasta')
        await fill('Nome', value)
        await btn('Confirmar')
      } else if (k === 'copiar' || k === 'recortar') {
        await use('Arquivos')
        if (value === 'hoje') await btn('Nuvem')
        await btn(source(value))
        await btn(k === 'copiar' ? 'Copiar' : 'Recortar')
      } else if (k === 'colar') {
        if (value === 'pc') await btn('Este PC')
        else {
          const folder = sol.example[0][1]
          await btn(folder)
          await btn(`Abrir ${folder}`)
        }
        await btn('Colar')
      } else if (k === 'excluir') {
        await use('Arquivos')
        await btn(source(value))
        await btn('Excluir')
      } else if (k === 'restaurar') {
        await use('Lixeira')
        await btn(source(value))
        await btn(`Restaurar ${source(value)}`)
      } else if (k === 'renomear:alvo') {
        await use('Arquivos')
        await btn(source('alvo'))
        await btn('Renomear')
        await fill('Nome', value)
        await btn('Confirmar')
      } else if (k === 'abrir') {
        await use('Arquivos')
        const name = value === 'alvo' ? sol.example[0][1] : source('hoje')
        await btn(name)
        await btn(`Abrir ${name}`)
      } else if (k === 'anexo') {
        await use('Mensagens')
        await pg.getByLabel('Anexar').selectOption(value)
      } else if (k === 'enviar') {
        await pg.getByPlaceholder('Escreva só sobre a missão').fill(value)
        await btn('Enviar')
      } else if (k === 'salvar:pc') {
        const [kind, name, body] = value.split('|')
        if (kind === 'imagem') {
          await btn('Exportar imagem')
          continue
        }
        if (kind === 'projeto') {
          await use('Desenho')
          await btn('Círculo')
        }
        if (kind === 'texto') {
          await use('Texto')
          await fill('Texto', body)
        }
        if (kind === 'slides') {
          await use('Slides')
          await fill('Slide 1', body.split('~')[0])
          await fill('Slide 2', body.split('~')[1])
        }
        await fill('Nome do arquivo', name)
        await btn('Salvar')
      } else if (k === 'apresentar') {
        await btn('Apresentar após salvar')
        await btn('Próximo')
      } else {
        await use(c.apps[0])
        if (k === 'pago') await pg.getByRole('spinbutton').fill(value)
        else if (k === 'pix') await btn('Confirmar Pix simulado')
        else if (k.startsWith('cel:')) await fill(c.labels[+k.slice(4)], value)
        else if (k === 'grafico') await btn(value === '1' ? 'Somar coluna' : 'Gráfico de barras')
        else if (k === 'produto') await btn(value === '0' ? 'Carrinho A' : 'Carrinho B')
        else if (k === 'mes') await btn(['', 'Compra', 'Dividendo', 'Venda'][+value])
        else if (k === 'linha')
          await btn(c.model === 'jornal' ? `Edição ${+value + 1}` : c.labels[+value])
        else if (k === 'voto') await btn(c.labels[+value])
        else if (['periodos', 'lado', 'altura'].includes(k)) {
          const label =
            k === 'lado'
              ? 'Largura'
              : k === 'altura'
                ? 'Altura'
                : c.model === 'juros'
                  ? 'Períodos'
                  : 'Semanas'
          for (let z = k === 'periodos' ? 0 : 1; z < +value; z++) await btn(`Aumentar ${label}`)
        } else throw Error(k)
      }
    }

    await pg.waitForFunction(
      (id) => window.state.play.id === id && window.state.play.steps.length > 0,
      c.id,
    )
    const state = await pg.evaluate(() => window.state)
    states.push(state)
  }
  console.error('Rodadas concluídas', states.length)
  assert.equal(states.length, 100)
  await pg.setViewportSize({ width: 360, height: 750 })
  await pg.locator('main').evaluate((x) => {
    x.style.width = '100%'
  })
  for (const a of data) {
    await show(a.config.id)
    await pg.locator('.sv-icons button').first().click()
    const issues = await pg
      .locator('.sv')
      .evaluate((e) =>
        [e, ...e.querySelectorAll('.sv-content,.sv-ground,.sv-guide')]
          .filter((x) => x.scrollWidth > x.clientWidth + 2)
          .map((x) => x.className),
      )
    assert.deepEqual(issues, [], a.config.id)
  }
  console.error('Largura de 360 px conferida')
  assert.deepEqual(errors, [])
  process.stdout.write(JSON.stringify(states))
} finally {
  await b.close()
}
