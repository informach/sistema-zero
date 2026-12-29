import assert from 'node:assert/strict'
import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Criar, Minhas criações e as portas das ferramentas, nas sete faixas, no Chromium. `--fotos` guarda
 * tudo em `.cache/fase1-familias/criar/`; `--so=criar` roda uma tela e `--faixa=faisca`, uma faixa.
 */
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const so = valor('so')
const soFaixa = valor('faixa')

const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const tocar = (nome) => (p) => p.getByRole('button', { name: nome, exact: true }).first().click()

async function conferirCapa(page) {
  const { searchParams } = new URL(page.url())
  const largura = { explorador: 400, construtor: 312, inventor: 280 }[searchParams.get('faixa')]
  const faixa = searchParams.get('faixa')
  const tela = page.viewportSize().width
  await page.evaluate(() => document.fonts.ready)
  if (faixa === 'faisca' && tela === 390) {
    const medidas = await page.locator('.kz-criar-blocos .kz-comeco').evaluateAll((blocos) =>
      blocos.map((bloco) => {
        const { x, y, width, height } = bloco.getBoundingClientRect()
        return [x, Math.round(y), width, height]
      }),
    )
    const topo = medidas[0][1]
    assert.deepEqual(
      medidas,
      [0, 1, 2, 3, 4, 5].map((i) => [i % 2 ? 203 : 16, topo + 183 * (i >> 1), 171, 167]),
    )
  }
  if (['construtor', 'inventor', 'arquiteto', 'visionario', 'realizador'].includes(faixa)) {
    const artes = page.locator('.kz-arte-ferramenta')
    const lado = tela < 640 ? 52 : ['construtor', 'inventor'].includes(faixa) ? 68 : 64
    const tamanhos = await artes.evaluateAll((itens) =>
      itens.map((arte) => {
        const { width, height } = arte.getBoundingClientRect()
        return [width, height]
      }),
    )
    assert.ok(tamanhos.length > 0)
    for (const tamanho of tamanhos) assert.deepEqual(tamanho, [lado, lado])
  }
  if (faixa === 'construtor' && tela === 834) {
    const molda = page.locator('.kz-escolha-projeto').filter({ hasText: 'Molda' })
    assert.equal(Math.round((await molda.boundingBox()).height), 148)
  }
  if (['arquiteto', 'visionario', 'realizador'].includes(faixa)) {
    const cartao = page.locator('[aria-labelledby="criar-continuar"]')
    const previa = await cartao.locator('.kz-foto').boundingBox()
    if (tela === 834) assert.equal(previa.width, 150)
    if (tela < 640) {
      const texto = await cartao.locator('.kz-continuar__texto').boundingBox()
      const botao = await cartao.locator('.kz-acoes').boundingBox()
      assert.ok(Math.abs(previa.width - previa.height * 1.6) < 0.1)
      assert.ok(botao.y > texto.y + texto.height)
      assert.equal(botao.x, previa.x)
    }
  }
  if (!largura) return
  const arte = page.locator('.kz-continuar-na-cor .kz-destaque__arte')
  const img = arte.locator('img').first()
  await img.waitFor()
  if (
    searchParams.get('faixa') === 'explorador' &&
    [390, 834].includes(page.viewportSize().width)
  ) {
    const alturas = await page
      .locator('.kz-grade .kz-comeco')
      .evaluateAll((cartoes) =>
        cartoes.map((cartao) => Math.round(cartao.getBoundingClientRect().height)),
      )
    // Os quatro primeiros são os aprovados. O Sonora e o Meu Computador ficam do mesmo tamanho.
    const quatro = page.viewportSize().width === 390 ? [176, 176, 176, 193] : [177, 177, 205, 205]
    assert.deepEqual(alturas.slice(0, 4), quatro)
    assert.equal(alturas.length, 6)
    assert.deepEqual(
      alturas.filter((altura) => altura < Math.min(...quatro) || altura > Math.max(...quatro)),
      [],
    )
  }
  const quadro = await arte.boundingBox()
  const capa = await img.boundingBox()
  assert.deepEqual(capa, quadro, 'a capa ocupa toda a coluna')
  if (page.viewportSize().width < 640) {
    assert.ok(Math.abs(capa.height - capa.width * 0.75) < 1, 'no celular a capa fica em 4 por 3')
  } else if (page.viewportSize().width >= 834) {
    assert.equal(capa.width, largura)
  }
}

/** [tela, cena, nome da foto, faixas, toques] */
const TELAS = [
  ['criar', 'cheia', 'Criar', FAIXAS, conferirCapa],
  ['criar', 'vazia', 'CriarVazio', FAIXAS],
  ['criar', 'fechada', 'CriarFechada', FAIXAS],
  ['criar', 'falha', 'CriarNao', FAIXAS.slice(0, 5)],
  ['criar', 'algumas', 'CriarFaltou', FAIXAS.slice(0, 5)],
  ['criar', 'cheia', 'CriarOpcoes', ['explorador'], tocar('Mais opções de Dragao verde')],
  ['todas', 'cheia', 'CriarTodas', ['explorador']],
  ['todas', 'vazia', 'CriarTodasVazio', ['explorador']],
  ['todas', 'falha', 'CriarTodasNao', ['explorador']],
  ['ferramentas', 'cheia', 'CriarPorFerramenta', ['construtor', 'inventor', 'arquiteto']],
  ['ferramentas', 'falha', 'CriarPorFerramentaNao', ['construtor']],
  ['porta', 'acesso', 'FerFechada', FAIXAS],
  ['porta', 'guardada', 'FerGuardada', ['explorador', 'construtor', 'realizador']],
  ['porta', 'faixa', 'FerFaixa', ['explorador', 'construtor', 'inventor']],
  ['porta', 'semblocos', 'FerSemBlocos', ['explorador', 'construtor']],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/criar-browser.tsx',
    artifacts: 'criar',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      roteiros: TELAS.filter(([tela]) => !so || tela === so).flatMap(
        ([tela, cena, nome, faixas, toques]) =>
          faixas
            .filter((faixa) => !soFaixa || faixa === soFaixa)
            .map((faixa) => ({
              nome: `${nome}-${faixa}`,
              endereco: `faixa=${faixa}&tela=${tela}&cena=${cena}`,
              toques,
              larguras: toques === conferirCapa ? [1440, 834, 768, 390, 320] : undefined,
            })),
      ),
    }),
)
console.log('Criar e Minhas criações conferidos no navegador.')
