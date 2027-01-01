import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// Estes três contextos não partilham IndexedDB. O BFF de prova exige a versão
// exata e pode perder uma resposta depois de ter aceitado uma escrita.
const viewer = '11111111-1111-4111-8111-111111111111'
let disco = { arquivos: [], pastas: [] }
let revisao = 'novo'
let perderResposta = true
let recusas = 0
let faixaAtiva = 'realizador'
async function api(req, url, send) {
  if (url.pathname !== '/api/meu-computador') return send({}, 404)
  if (
    req.headers['x-sz-session'] !== viewer ||
    req.headers['x-sz-viewer'] !== viewer ||
    req.headers['x-sz-faixa'] !== faixaAtiva
  )
    return send({}, 403)
  const tag = req.headers['x-sz-revisao']
  if (req.method === 'GET')
    return tag === revisao ? send({}, 204) : send(disco, 200, { 'x-sz-revisao': revisao })
  const partes = []
  for await (const parte of req) partes.push(parte)
  if (tag !== revisao) {
    recusas++
    return send({}, 409)
  }
  const corpo = Buffer.concat(partes)
  disco = JSON.parse(
    (req.headers['content-type'] === 'application/gzip' ? gunzipSync(corpo) : corpo).toString(),
  )
  revisao = `"${crypto.randomUUID()}"`
  if (perderResposta) {
    perderResposta = false
    return send({}, 503)
  }
  return send({}, 204)
}
const botao = (raiz, name) => raiz.getByRole('button', { name, exact: true }).first()
async function abrir(p, nome) {
  await botao(p, 'Programas').click()
  await botao(p.locator('.kz-programas--menu'), nome).click()
}
const janela = (p) => p.locator('.kz-programa[data-em-uso=true]')
const sincronizado = (p) =>
  janela(p).getByText('Arquivos sincronizados com a sua conta.', { exact: true }).first().waitFor()
const atualizar = (p) => p.evaluate(() => window.dispatchEvent(new Event('focus')))
const campo = (p) => p.getByLabel('Meu texto', { exact: true })
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/meu-computador-browser.tsx',
    artifacts: 'computador-sincronizacao',
    sessionId: viewer,
    api,
    cacheEstatico: true,
  },
  async ({ page: desktop, novaPagina, origin }) => {
    const tablet = await novaPagina(),
      celular = await novaPagina()
    async function entrar(p, width, height) {
      await p.setViewportSize({ width, height })
      await p.goto(`${origin}/?faixa=realizador`, { timeout: 45000 })
      await abrir(p, 'Arquivos')
      await sincronizado(p)
    }
    await entrar(desktop, 1440, 900)
    await abrir(desktop, 'Texto')
    // A seta recolhe a seleção antes que o navegador informe selectionchange.
    await campo(desktop).fill('Meu título')
    for (const tecla of ['Control+a', 'Control+b', 'ArrowRight', 'Enter'])
      await desktop.keyboard.press(tecla)
    await desktop.keyboard.type('Segundo parágrafo')
    assert.deepEqual(await campo(desktop).locator('p').allTextContents(), [
      'Meu título',
      'Segundo parágrafo',
    ])
    await campo(desktop).fill('Primeira edição')
    await botao(desktop, 'Salvar').click()
    await janela(desktop)
      .getByText(/Sincronização pendente/)
      .first()
      .waitFor()
    // Simula a volta à página depois de perder a confirmação da primeira gravação.
    for (let i = 0; perderResposta && i < 100; i++) await desktop.waitForTimeout(100)
    assert.equal(perderResposta, false)
    await atualizar(desktop)
    await sincronizado(desktop)
    assert.equal(disco.arquivos.length, 1)
    await entrar(tablet, 834, 1112)
    await entrar(celular, 390, 844)
    for (const p of [tablet, celular]) {
      await p.locator('article .kz-suite-fileOpen').first().click()
      assert.equal(await campo(p).innerText(), 'Primeira edição')
    }
    await tablet.context().setOffline(true)
    await campo(tablet).fill('Texto do tablet')
    await janela(tablet)
      .getByText(/Sem conexão/)
      .first()
      .waitFor()
    await campo(celular).fill('Texto do celular')
    await sincronizado(celular)
    await tablet.context().setOffline(false)
    await sincronizado(tablet)
    assert.deepEqual(disco.arquivos.map((f) => f.dados.texto).sort(), [
      'Texto do celular',
      'Texto do tablet',
    ])
    await atualizar(desktop)
    await abrir(desktop, 'Arquivos')
    await desktop
      .getByText(/cópia em conflito/)
      .first()
      .waitFor()
    assert.equal(await desktop.locator('article').count(), 2)
    assert.equal(
      disco.arquivos.every((f) => f.versoes[0].dados.texto === 'Primeira edição'),
      true,
    )
    assert.equal(recusas, 0)
    // Sair antes dos 850 ms do envio normal também preserva a última edição.
    await atualizar(celular)
    await abrir(celular, 'Arquivos')
    await celular
      .getByText(/cópia em conflito/)
      .first()
      .waitFor()
    await celular
      .locator('article')
      .filter({ hasText: 'Texto do celular' })
      .locator('.kz-suite-fileOpen')
      .click()
    await campo(celular).fill('Fechei a página')
    await celular.goto('about:blank')
    for (let i = 0; i < 60 && !disco.arquivos.some((f) => f.dados.texto === 'Fechei a página'); i++)
      await tablet.waitForTimeout(100)
    assert.ok(disco.arquivos.some((f) => f.dados.texto === 'Fechei a página'))

    // Um aparelho que só tem o desenho da Faísca, ainda fora da conta, abre
    // pela primeira vez na faixa Explorador. Outros aparelhos já têm textos.
    const desenho = {
      id: crypto.randomUUID(),
      nome: 'Desenho antigo',
      tipo: 'Desenho',
      data: 1,
      pasta: 'Arte',
      dados: { marcas: [] },
      versoes: [{ data: 1, dados: { marcas: [] } }],
    }
    const chave = `sz:meu-computador:1:faisca:${viewer}`
    const antigo = { arquivos: [desenho], pastas: ['Arte'] }
    const ler = (p, key) =>
      p.evaluate(async (key) => {
        const db = await new Promise((ok, erro) => {
          const pedido = indexedDB.open('sz-kids-computador', 1)
          pedido.onupgradeneeded = () => pedido.result.createObjectStore('perfis')
          pedido.onsuccess = () => ok(pedido.result)
          pedido.onerror = () => erro(pedido.error)
        })
        try {
          return await new Promise((ok, erro) => {
            const t = db.transaction('perfis', 'readwrite')
            const store = t.objectStore('perfis')
            const r = store.get(key)
            t.oncomplete = () => ok(r.result)
            t.onabort = () => erro(t.error)
          })
        } finally {
          db.close()
        }
      }, key)
    const migracao = await novaPagina()
    await migracao.addInitScript(
      ({ chave, antigo }) => {
        if (!location.search.includes('faixa=explorador')) return
        const r = indexedDB.open('sz-kids-computador', 1)
        r.onupgradeneeded = () => r.result.createObjectStore('perfis')
        r.onsuccess = () => {
          const t = r.result.transaction('perfis', 'readwrite')
          t.objectStore('perfis').put(antigo, chave)
          t.oncomplete = () => r.result.close()
        }
      },
      { chave, antigo },
    )
    const esperados = [...disco.arquivos, desenho]
    for (const faixa of [
      'explorador',
      'construtor',
      'inventor',
      'arquiteto',
      'visionario',
      'realizador',
    ]) {
      faixaAtiva = faixa
      await migracao.goto(`${origin}/?faixa=${faixa}`)
      await abrir(migracao, 'Arquivos')
      await sincronizado(migracao)
      assert.equal(await migracao.locator('article').count(), esperados.length)
      assert.deepEqual(disco.arquivos, esperados)
      assert.deepEqual(disco.pastas, ['Arte'])
      assert.deepEqual(await ler(migracao, chave), antigo)
    }
  },
)
