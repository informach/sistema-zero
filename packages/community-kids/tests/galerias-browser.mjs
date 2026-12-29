import assert from 'node:assert/strict'
import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * A galeria das ferramentas nas sete faixas, no Chromium. `--fotos` guarda tudo em
 * `.cache/fase1-familias/galerias/`; `--so=pinta` roda uma ferramenta, `--faixa=faisca`, uma faixa, e
 * `--nome=GalBusca`, uma tela.
 */
const valor = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const so = valor('so')
const soFaixa = valor('faixa')
const soNome = valor('nome')
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const DESDE_CONSTRUTOR = FAIXAS.slice(2)
const botao = (nome) => (p) => p.getByRole('button', { name: nome, exact: true }).first().click()

async function conferirModelos(page) {
  if (new URL(page.url()).searchParams.get('faixa') !== 'faisca') return
  const fotos = page.locator('.kz-comeco--claro .kz-comeco__arte > img')
  await fotos.first().waitFor()
  const caixas = await fotos.evaluateAll((imgs) =>
    imgs.map((img) => img.getBoundingClientRect().toJSON()),
  )
  assert.equal(caixas.length, 3)
  if (page.viewportSize().width !== 1440) return
  for (const [i, caixa] of caixas.entries()) {
    assert.equal(caixa.width, 150)
    assert.equal(caixa.height, 112)
    if (i) assert.equal(caixa.left - caixas[i - 1].right, 16)
  }
}

/** [ferramenta, cena, nome da foto, faixas, toques] */
async function conferirCapa(page) {
  const faixa = new URL(page.url()).searchParams.get('faixa')
  if (!['construtor', 'inventor'].includes(faixa)) return
  const capa = page.locator('.kz-galeria__capa')
  const arte = capa.locator('.kz-destaque__arte')
  const largura = page.viewportSize().width
  if (largura < 640) {
    assert.ok(await capa.isVisible())
    assert.ok(await arte.isHidden(), 'No celular a capa deixa lugar para a lista')
    return
  }
  const [caixa, foto] = await Promise.all([capa.boundingBox(), arte.boundingBox()])
  assert.ok(caixa && foto && Math.abs(foto.width - caixa.width / 2.7) < 1, 'Proporção da capa')
  const linha = page.locator('.kz-galeria__procurar')
  const ordem = await linha.locator(':scope > .kz-filtro').boundingBox()
  const filtros = await linha.locator('.kz-galeria__filtros').boundingBox()
  assert.ok(ordem && filtros && ordem.y + ordem.height <= filtros.y, 'Filtros abaixo da ordem')
}

async function conferirGaleriaVazia(page) {
  const params = new URL(page.url()).searchParams
  const faixa = params.get('faixa')
  if (!DESDE_CONSTRUTOR.includes(faixa)) return
  const galeria = page.locator('.kz-galeria')
  const pensa = params.get('ferramenta') === 'pensa'
  assert.equal(await galeria.locator('.kz-fecho').count(), pensa ? 0 : 1)
  if (page.viewportSize().width !== 1440 || ['construtor', 'inventor'].includes(faixa)) return
  // A altura da galeria é definida pelo contêiner do editor no app.
  await galeria.evaluate((el) => {
    el.parentElement.style.height = '900px'
  })
  const cartao = await galeria.locator('.kz-recado--pagina').boundingBox()
  assert.equal(Math.round(cartao.height), 620)
}

const TELAS = [
  ['estudio', 'cheia', 'GalEstudio', FAIXAS, conferirModelos],
  ['pinta', 'cheia', 'GalPinta', FAIXAS, conferirCapa],
  ['molda', 'cheia', 'GalMolda', FAIXAS],
  ['pensa', 'cheia', 'GalPensa', FAIXAS],
  ['estudio', 'vazia', 'GalEstudioVazia', FAIXAS, conferirGaleriaVazia],
  ['pensa', 'vazia', 'GalPensaVazia', FAIXAS, conferirGaleriaVazia],
  ['pinta', 'falha', 'GalNao', FAIXAS],
  ['pinta', 'sumiu', 'GalSumiu', ['faisca', 'explorador', 'arquiteto']],
  ['pinta', 'espera', 'GalEspera', ['faisca', 'construtor', 'realizador']],
  [
    'pinta',
    'caixa',
    'GalCaixa',
    ['explorador', 'construtor', 'realizador'],
    (p) =>
      p
        .getByRole('button', { name: /Tirei daqui|Ver e trazer de volta/ })
        .first()
        .click(),
  ],
  [
    'estudio',
    'cheia',
    'GalMais',
    FAIXAS,
    async (p) => {
      const abrir = p.getByRole('button', { name: 'Mais opções de O robô e o sapo' }).first()
      const faixa = new URL(p.url()).searchParams.get('faixa')
      const janela = !DESDE_CONSTRUTOR.includes(faixa) || p.viewportSize().width < 640
      await abrir.click()
      const menu = p.getByRole('dialog')
      await menu.getByRole('button', { name: /^Fazer uma cópia/ }).waitFor()
      assert.equal(await menu.locator('.kz-janela__foto').count(), janela ? 1 : 0)
      if (janela) {
        assert.equal(await menu.getByRole('heading').innerText(), 'O robô e o sapo')
        await p.keyboard.press('Escape')
        await menu.waitFor({ state: 'hidden' })
        assert.ok(await abrir.evaluate((el) => el === document.activeElement))
        await abrir.click()
      }
    },
  ],
  ['pinta', 'cheia', 'GalNome', DESDE_CONSTRUTOR, botao('Mudar o nome de O castelo')],
  [
    'pinta',
    'cheia',
    'GalNome',
    ['explorador'],
    async (p) => {
      await botao('Mais opções de O castelo')(p)
      await p.getByRole('button', { name: /Mudar o nome/ }).click()
    },
  ],
  [
    'estudio',
    'cheia',
    'GalNomeJogo',
    ['construtor', 'arquiteto'],
    async (p) => {
      await botao('Mais opções de O robô e o sapo')(p)
      await botao('Mudar o nome')(p)
    },
  ],
  ['pinta', 'cheia', 'GalTirei', ['construtor', 'realizador'], botao('Tirar daqui O castelo')],
  ['pinta', 'copia', 'GalCopiaNao', DESDE_CONSTRUTOR, botao('Fazer uma cópia de O castelo')],
  [
    'pinta',
    'cheia',
    'GalSelecionar',
    ['inventor', 'realizador'],
    async (p) => {
      await botao('Selecionar')(p)
      await botao('Escolher O castelo')(p)
    },
  ],
  [
    'estudio',
    'cheia',
    'GalBusca',
    ['construtor', 'visionario'],
    (p) => p.getByRole('searchbox').fill('robo'),
  ],
  [
    'estudio',
    'cheia',
    'GalSemBusca',
    ['construtor', 'visionario'],
    (p) => p.getByRole('searchbox').fill('dinossauro'),
  ],
]

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/galerias-browser.tsx',
    artifacts: 'galerias',
    sessionId: '11111111-1111-4111-8111-111111111111',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      pausa: 450,
      roteiros: TELAS.filter(
        ([ferramenta, , nome]) =>
          (!so || ferramenta === so) && (!soNome || soNome.split(',').includes(nome)),
      ).flatMap(([ferramenta, cena, nome, faixas, toques]) =>
        faixas
          .filter((faixa) => !soFaixa || faixa === soFaixa)
          .map((faixa) => ({
            nome: `${nome}-${faixa}`,
            endereco: `faixa=${faixa}&ferramenta=${ferramenta}&cena=${cena}`,
            larguras: ['GalTirei', 'GalCopiaNao', 'GalNome', 'GalMais'].includes(nome)
              ? [1440, 768, 390, '320x640', '844x390']
              : undefined,
            toques,
          })),
      ),
    }),
)
console.log('As galerias das quatro ferramentas conferidas no navegador.')
