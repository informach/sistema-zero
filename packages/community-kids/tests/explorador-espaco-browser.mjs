import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Meu espaço, liga, ajuda, oficinas, quarto e personagem do Explorador no Chromium (24/12/2026):
 * nada passa da largura, toda imagem existe e as janelas do quarto e do personagem abrem e fecham.
 * As peças 3D são privadas: aqui cada modelo é um cubo e cada miniatura é um desenho simples.
 * `--fotos` guarda a foto de cada tela em `.cache/fase1-familias/explorador-espaco/`; `--so=a,b`
 * confere só essas telas.
 */
const fotos = process.argv.includes('--fotos')
const so = process.argv
  .find((a) => a.startsWith('--so='))
  ?.slice(5)
  .split(',')
const TELAS = [
  'espaco',
  'conquistas',
  'conquistas-vazio',
  'jeito',
  'dias',
  'ferias',
  'certificados',
  'certificados-vazio',
  'acervo',
  'acervo-vazio',
  'liga',
  'liga-desligada',
  'perfil',
  'ajuda',
  'ajuda-assunto',
  'ajuda-passos',
  'oficinas',
  'oficinas-vazio',
  'oficina-preparar',
  'oficina-fim',
]
const LARGURAS = [1280, 768, 390]

/** Um cubo de 40 cm em GLB (24 vértices não fazem falta aqui: 8 bastam). */
function cubo() {
  const p = new Float32Array(
    [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [
      i & 1 ? 0.2 : -0.2,
      i & 2 ? 0.4 : 0,
      i & 4 ? 0.2 : -0.2,
    ]),
  )
  const f = new Uint16Array([
    0, 2, 1, 1, 2, 3, 4, 5, 6, 5, 7, 6, 0, 1, 4, 1, 5, 4, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3,
    5, 3, 7, 5,
  ])
  const bin = Buffer.concat([Buffer.from(p.buffer), Buffer.from(f.buffer)])
  let json = JSON.stringify({
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [0.86, 0.6, 0.35, 1] } }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: 96 },
      { buffer: 0, byteOffset: 96, byteLength: 72 },
    ],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 8,
        type: 'VEC3',
        min: [-0.2, 0, -0.2],
        max: [0.2, 0.4, 0.2],
      },
      { bufferView: 1, componentType: 5123, count: 36, type: 'SCALAR' },
    ],
  })
  while (json.length % 4) json += ' '
  const cab = Buffer.alloc(20)
  cab.write('glTF', 0)
  cab.writeUInt32LE(2, 4)
  cab.writeUInt32LE(28 + json.length + bin.length, 8)
  cab.writeUInt32LE(json.length, 12)
  cab.write('JSON', 16)
  const meio = Buffer.alloc(8)
  meio.writeUInt32LE(bin.length, 0)
  meio.write('BIN\0', 4, 'latin1')
  return Buffer.concat([cab, Buffer.from(json), meio, bin])
}
const CUBO = cubo()
const MINIATURA =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect x="14" y="26" width="52" height="40" rx="8" fill="#c98a4b"/><rect x="22" y="14" width="36" height="22" rx="8" fill="#e0a868"/></svg>'

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/explorador-espaco-browser.tsx',
    artifacts: 'explorador-espaco',
    sessionId: '33333333-3333-4333-8333-333333333333',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async ({ page, origin, artifacts }) => {
    for (const rota of ['**/api/morada3d/**', '**/api/avatar3d/**', '**/api/**/pack/**'])
      await page.route(rota, (route) =>
        new URL(route.request().url()).pathname.endsWith('.glb')
          ? route.fulfill({ body: CUBO, contentType: 'model/gltf-binary' })
          : route.fulfill({ body: MINIATURA, contentType: 'image/svg+xml' }),
      )
    const foto = async (nome, fullPage = false) => {
      if (fotos) await page.screenshot({ path: join(artifacts, `${nome}.png`), fullPage })
    }
    const conferir = async (nome) => {
      const medida = await page.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        quebradas: [...document.images]
          .filter((i) => i.complete && i.naturalWidth === 0)
          .map((i) => i.getAttribute('src')),
        amarelos: document.querySelectorAll('main .fx-botao--amarelo').length,
      }))
      assert.ok(medida.sobra <= 0, `${nome}: passa ${medida.sobra}px da largura`)
      assert.deepEqual(medida.quebradas, [], `${nome}: imagem quebrada`)
      assert.ok(medida.amarelos <= 1, `${nome}: ${medida.amarelos} botões amarelos`)
    }
    const abrir = async (tela, largura, extra = '') => {
      await page.setViewportSize({ width: largura, height: largura < 500 ? 844 : 900 })
      await page.goto(`${origin}/?tela=${tela}${extra}`)
      await page.locator('main :is(h1, h2)').first().waitFor()
      await page.waitForLoadState('networkidle')
    }
    for (const tela of TELAS) {
      if (so && !so.includes(tela)) continue
      for (const largura of LARGURAS) {
        await abrir(tela, largura)
        await conferir(`${tela}-${largura}`)
        await foto(`${tela}-${largura}`, true)
      }
    }
    if (!so || so.includes('apelido')) {
      await abrir('espaco', 1280)
      await page.getByRole('button', { name: /mudar .*nome/i }).click()
      await page.getByRole('dialog').waitFor()
      await conferir('apelido')
      await page.getByRole('textbox').waitFor()
      await foto('apelido-1280')
      await page.getByRole('textbox').fill('L')
      await page.getByRole('button', { name: 'Guardar', exact: true }).click()
      await page.getByText('Escreva pelo menos 2 letras.').waitFor()
      await foto('apelido-erro-1280')
    }
    const botao = (nome) => page.getByRole('button', { name: nome, exact: true })
    const janela = async (titulo, nome) => {
      await page.getByRole('dialog', { name: titulo }).waitFor()
      await page.waitForTimeout(300)
      await conferir(nome)
      await foto(nome)
    }
    // O guia só abre na primeira visita do aparelho.
    const quarto = async (largura, extra = '') => {
      await page.goto(origin)
      await page.evaluate(() => localStorage.clear())
      await abrir('quarto', largura, extra)
      await botao('Vamos lá!').waitFor()
    }
    /** Uma peça que custa moedas, na primeira leva da categoria aberta. */
    const paga = () => page.getByRole('button', { name: /moedas/ }).first()
    if (!so || so.includes('quarto')) {
      for (const largura of LARGURAS) {
        await quarto(largura)
        await janela('Monte o seu quarto!', `quarto-guia-${largura}`)
        await botao('Vamos lá!').click()
        await page.waitForTimeout(1200)
        await conferir(`quarto-${largura}`)
        await foto(`quarto-${largura}`)
        await botao('Construir').click()
        await conferir(`quarto-construir-${largura}`)
        await foto(`quarto-construir-${largura}`)
        await botao('No quarto').click()
        await conferir(`quarto-lista-${largura}`)
        await foto(`quarto-lista-${largura}`)
      }
      await page.setViewportSize({ width: 1280, height: 900 })
      const achar = page.getByRole('button', { name: /^Achar: / }).first()
      await achar.click()
      await page
        .getByRole('button', { name: /^Mexer: / })
        .first()
        .click()
      await page.getByRole('group', { name: 'Mudar de lugar' }).waitFor()
      await foto('quarto-peca')
      await botao('Pronto').click()
      await botao('Decorar').click()
      await paga().click()
      await janela('Quer esta peça?', 'quarto-comprar')
      await botao('Quero!').click()
      await page.getByText('Toque no lugar', { exact: false }).first().waitFor()
      await foto('quarto-na-mao')
      await quarto(1280, '&cenario=sem-moedas')
      await botao('Vamos lá!').click()
      await paga().click()
      await janela('Ainda não dá.', 'quarto-sem-moedas')
      for (const [cenario, titulo] of [
        ['duas-versoes', 'Seu quarto mudou em outro lugar.'],
        ['nao-guardou', 'Não guardou agora.'],
      ]) {
        await quarto(1280, `&cenario=${cenario}`)
        await botao('Vamos lá!').click()
        await botao('Clima').click()
        await page.locator('[data-quarto] li button[aria-pressed="false"]').first().click()
        await botao('Pronto').click()
        await janela(titulo, `quarto-${cenario}`)
      }
    }
    if (!so || so.includes('personagem')) {
      for (const largura of LARGURAS) {
        await abrir('personagem', largura)
        await botao('Surpresa!').waitFor()
        await page.waitForTimeout(1500)
        await conferir(`personagem-${largura}`)
        await foto(`personagem-${largura}`)
        await botao('Tirar foto').click()
        await page.waitForTimeout(500)
        await conferir(`personagem-foto-${largura}`)
        await foto(`personagem-foto-${largura}`)
      }
      await abrir('personagem', 1280, '&cenario=primeira-vez')
      await janela('Quais roupas você quer ver?', 'personagem-pecas')
      await abrir('personagem', 1280)
      await botao('Roupa').click()
      await paga().click()
      await page.getByText('Você está experimentando').waitFor()
      await foto('personagem-previa')
      await page.getByRole('button', { name: /^Quero por / }).click()
      await janela('Quer esta peça?', 'personagem-comprar')
      await abrir('personagem', 1280, '&cenario=nao-guardou')
      await botao('Surpresa!').click()
      await botao('Pronto').click()
      await janela('Não guardou agora.', 'personagem-nao-guardou')
    }
  },
)
console.log('Meu espaço do Explorador conferido no navegador.')
