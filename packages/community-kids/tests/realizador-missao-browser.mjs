import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// As atividades publicadas entram no mesmo componente da aula e da prática avulsa.
const configs = {}
for (const arquivo of [
  'bibliotecas/computacao-realizador-intermediario.json',
  'bibliotecas/matematica-realizador-intermediario.json',
  'cursos/computacao/aula-1.manifesto.json',
  'cursos/computacao/aula-8.manifesto.json',
]) {
  const url = new URL(
    '../../../docs/aulas-interativas/realizador/simuladores/' + arquivo,
    import.meta.url,
  )
  JSON.parse(readFileSync(url, 'utf8'), (_, v) => {
    if (v?.mechanic === 'simulador' && v.apps) configs[v.id] = v
    return v
  })
}
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/realizador-missao.tsx',
    artifacts: 'realizador-missao',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_r, _u, send) => send({}, 404),
  },
  async ({ page, origin }) => {
    const erros = []
    page.on('pageerror', (e) => erros.push(e.message))
    await page.setViewportSize({ width: 1440, height: 900 })
    page.setDefaultTimeout(7500)
    await page.addInitScript((c) => {
      window.missao = c[location.hash.slice(1)]
    }, configs)
    const botao = (name) => page.getByRole('button', { name, exact: true }).first()
    async function abrir(id, app, aula = false) {
      assert.ok(configs[id], id)
      await page.goto(origin + '/?' + (aula ? 'aula' : id) + '#' + id)
      await botao(app).click()
      if (await botao('Abrir ' + app).count()) await botao('Abrir ' + app).click()
      await page.locator('.kz-suite-window').first().waitFor()
    }
    const passos = async () => JSON.parse(await page.locator('[data-jogada]').textContent())
    // A missão de pesquisa abre a Planilha guiada automaticamente.
    await page.goto(origin + '/?aula#rl-0-8-3')
    await botao('Abrir Planilha').click()
    await page.locator('.kz-suite-window').first().waitFor()
    const celula = (id) => page.locator(`[data-id="${id}"]`)
    assert.equal(await celula('A1').textContent(), '2')
    assert.equal(await celula('A12').textContent(), '17')
    for (const [id, valor] of [
      ['A1', '12'],
      ['B1', '=SOMA(A1:A2)'],
    ]) {
      await celula(id).click()
      await page.keyboard.type(valor)
      await page.keyboard.press('Enter')
    }
    assert.equal(await celula('B1').textContent(), '17')
    await botao('Etapas da missão').click()
    assert.equal(await page.getByLabel('Célula A1', { exact: true }).inputValue(), '12')
    await page.getByLabel('Célula A2', { exact: true }).fill('7')
    await botao('Abrir Planilha').click()
    await celula('A2').waitFor()
    assert.equal(await celula('A2').textContent(), '7')
    assert.equal(await celula('B1').textContent(), '19')
    assert.deepEqual(await passos(), [])
    await abrir('lab-1-1-2-1', 'Planilha')
    await page.locator('[data-id="B2"]').click()
    await page.keyboard.type('5')
    await page.keyboard.press('Enter')
    assert.deepEqual(await passos(), [['cel:0', '5']])
    await botao('Gráfico').click()
    assert.deepEqual((await passos()).at(-1), ['grafico', '2'])
    await abrir('lab-0-1-2-1', 'Arquivos', true)
    await botao('Abrir Lista de compras').click()
    await page
      .getByText('Café: 20 pacotes. Feijão: 30 pacotes. Para o dia 22.', { exact: true })
      .waitFor()
    await botao('Voltar aos arquivos').click()
    await page.reload()
    await botao('Texto').click()
    await page.locator('.tiptap').fill('Pedido de teste')
    await botao('Salvar').click()
    assert.deepEqual(await passos(), [
      ['rascunho:Texto', 'Pedido de teste'],
      ['salvar:pc', 'texto|Pedido de café e feijão|Pedido de teste'],
    ])
    await abrir('lab-0-1-0-0', 'Arquivos')
    await botao('Abrir Nuvem').click()
    await botao('Opções de Folha de pagamento').click()
    await botao('Compartilhar').click()
    await botao('Só eu').click()
    await botao('Abrir Folha de pagamento').click()
    assert.deepEqual(await passos(), [
      ['acesso:folha', 'Só eu'],
      ['abrir', 'folha'],
    ])
    await abrir('lab-0-1-2-2', 'Slides', true)
    const titulos = ['Freezer parado', 'Conserto ou troca', 'Trocar']
    for (const [i, titulo] of titulos.entries()) {
      await page.locator('.kz-suite-thumb').nth(i).click()
      await page.getByLabel('Título do slide', { exact: true }).fill(titulo)
    }
    await page.locator('.kz-suite-notes textarea').fill('Explicar o custo')
    await botao('Salvar').click()
    await botao('Apresentar').click()
    await page.locator('.kz-suite-present').waitFor()
    assert.deepEqual((await passos()).at(-1), ['apresentar', titulos.join('~')])
    await botao('Encerrar').click()
    await botao('Aumentar a janela').click()
    await botao('Arquivo').click()
    await botao('Abrir arquivo').click()
    await botao('Abrir Decisão do freezer').click()
    await page.locator('.kz-suite-thumb').nth(2).click()
    assert.equal(await page.locator('.kz-suite-notes textarea').inputValue(), 'Explicar o custo')
    await abrir('lab-0-1-2-0', 'Calculadora')
    for (const x of ['3', '+', '4', '=']) await botao(x).click()
    assert.match(await page.locator('.kz-suite-display').innerText(), /7/)
    assert.deepEqual(await passos(), [])
    await abrir('rl-0-1-3', 'Arquivos', true)
    await botao('Abrir Nuvem').click()
    await botao('Opções de Escala revisada').click()
    await botao('Copiar').click()
    // O comando Copiar abre origem e destino lado a lado.
    await page.locator('.kz-programa--par').last().waitFor()
    await botao('Colar').click()
    assert.deepEqual(await passos(), [
      ['copiar', 'nova'],
      ['colar', 'pc'],
    ])
    assert.deepEqual(erros, [])
  },
)
