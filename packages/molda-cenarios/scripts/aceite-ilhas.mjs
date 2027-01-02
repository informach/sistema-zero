// Execute com a oficina local na porta 4593. Portal e revisões ficam em memória.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright-core'

const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1380, height: 900 } })
  p.setDefaultTimeout(16000)
  const erros = []
  const leitores = new Set()
  p.on('worker', (worker) => {
    if (worker.url().includes('prancha.worker')) leitores.add(worker)
  })
  p.on('pageerror', (e) => erros.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text().slice(0, 200))
  })
  await p.goto('http://127.0.0.1:4593/?vazio=1')
  await p.waitForLoadState('networkidle')
  await p.waitForFunction(() => window.__cenarios)
  const dir = '../members/src/application/cenarios/'
  const ler = (n) => JSON.parse(fs.readFileSync(dir + n + '.generated.json'))
  await p.evaluate(
    async (data) => {
      const h = window.__cenarios.host
      h.referencia = async () => data
      const conteudo = { versao: 1, base: data.digest, pecas: [] }
      const hash = async (c) =>
        Array.from(
          new Uint8Array(
            await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(c))),
          ),
          (b) => b.toString(16).padStart(2, '0'),
        ).join('')
      let ativa = { revisao: 0, conteudo, digest: await hash(conteudo) },
        anteriores = []
      h.aventura = {
        painel: async () => ({ ativa, anteriores }),
        publicar: async (_, q) => {
          const nova =
            'restaurar' in q ? conteudo : { ...conteudo, pecas: [{ id: 'f03/1', x: 0.25, z: 0 }] }
          if (q.digest !== (await hash(nova))) throw Error('digest divergente')
          anteriores.unshift(ativa)
          ativa = { revisao: ativa.revisao + 1, digest: q.digest, conteudo: nova }
          return ativa
        },
      }
    },
    { ...ler('ilhas'), ensaio: ler('ensaio'), staging: true },
  )
  await p.locator('select').first().selectOption('oficial')
  await p.getByText('Abrir ilhas do Arquipélago').click()
  await p.getByText(/Arraste para girar/).waitFor()
  const tela = p.locator('dialog canvas')
  const original = await tela.screenshot()
  assert.equal(leitores.size, 1, 'A leitura das malhas deve sair da thread da interface')
  const destino = p.getByLabel('Área', { exact: true })
  await destino.selectOption('17')
  await p.getByText(/Arraste para girar/).waitFor()
  assert.ok(!original.equals(await tela.screenshot()), 'O Recanto deve substituir a Horta')
  await destino.selectOption('3')
  await p.getByText(/Arraste para girar/).waitFor()
  assert.ok(original.equals(await tela.screenshot()), 'A revisão da área deve ser idêntica')
  await p.getByRole('slider').first().press('ArrowRight')
  assert.equal(leitores.size, 1, 'Reutilizar o leitor na troca de áreas')
  assert.ok(
    p.workers().some((worker) => leitores.has(worker)),
    'Leitor ativo após a troca',
  )
  const parcial = await tela.screenshot()
  assert.ok(!original.equals(parcial), 'A peça deve se mover na imagem')
  // Remontar a mesma vista força uma pintura integral, sem o recorte do arraste.
  await p.getByLabel('Colisores').check()
  await p.getByText(/Arraste para girar/).waitFor()
  await p.getByLabel('Colisores').uncheck()
  await p.getByText(/Arraste para girar/).waitFor()
  assert.ok(parcial.equals(await tela.screenshot()), 'O recorte deve preservar todos os pixels')
  await p.getByText('Guardar rascunho').click()
  await p.getByText(/R1 · 1 alteração/).waitFor()
  const bot = async (texto) => p.getByRole('button', { name: texto, exact: true }).click()
  await bot('Comparar com staging')
  await bot('Publicar em staging')
  await p.getByText(/Revisão 1 confirmada/).waitFor()
  await bot('Comparar com staging')
  await p.getByLabel('Versão para a próxima sessão').selectOption('0')
  await bot('Restaurar em staging')
  await p.getByText(/Revisão 2 confirmada/).waitFor()
  console.log('confirmação e reversão ok')
  await p.getByLabel('Área', { exact: true }).selectOption('5')
  await bot('Cais das Cores · barco')
  await bot('Jardim dos Ecos · trilha')
  await p.getByText(/Arraste para girar/).waitFor()
  await bot('Andar com a Capi')
  await p.getByText(/Arraste para girar/).waitFor()
  await p.locator('dialog canvas').focus()
  await p.keyboard.down('w')
  await p.waitForTimeout(1400)
  await p.keyboard.up('w')
  await bot('Cais das Cores · trilha')
  await bot('Piquenique · barco')
  await p.getByText(/Arraste para girar/).waitFor()
  console.log('rotas ok')
  const area = p.getByLabel('Área', { exact: true })
  const n = await area.locator('option').count()
  for (let j = 0; j < 6; j++)
    for (const i of [17, 28, n - 2, n - 1, 3]) {
      const t = Date.now()
      await area.selectOption(String(i))
      await p.getByText(/Arraste para girar/).waitFor()
      console.log('ms', j, i, Date.now() - t, await p.locator('dialog canvas').count())
    }
  for (const a of ['17', '28', '3']) {
    await p.getByLabel('Área', { exact: true }).selectOption(a)
    for (const fase of ['inicio', 'brotos', 'festa'])
      for (let f = 0; f < 7; f++) {
        await p.getByLabel('Momento da jornada').selectOption(fase)
        await p.getByLabel('Faixa', { exact: true }).selectOption(String(f))
        await p.getByText(/Arraste para girar/).waitFor()
      }
    await p.getByLabel('Colisores').check()
    await p.getByText(/Arraste para girar/).waitFor()
    console.log('ok', a)
  }
  await p.setViewportSize({ width: 390, height: 844 })
  assert.ok(await p.locator('dialog').evaluate((d) => d.scrollWidth <= d.clientWidth))
  assert.deepEqual(erros, [])
} finally {
  await b.close()
}
