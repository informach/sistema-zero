import assert from 'node:assert/strict'
import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * O Sonora nas sete faixas, no Chromium: "Minhas músicas", a mesa, as janelas e o bloco da aula, e o
 * que não pode se perder. `--fotos` guarda tudo em `.cache/fase1-familias/sonora/`; `--so=SonEd` roda
 * uma tela, `--faixa=faisca`, uma faixa, e `--sem-telas`, só o comportamento.
 */
const opcao = (nome) =>
  process.argv.find((arg) => arg.startsWith(`--${nome}=`))?.slice(nome.length + 3)
const so = opcao('so')
const soFaixa = opcao('faixa')

const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const PEQUENOS = FAIXAS.slice(0, 2)
const JOVENS = FAIXAS.slice(2)
const MESA = [1440, '1366x650', '1024x768', 834, 390, 320]
const TRES = [1440, 834, 390]

const botao = (page, name) => page.getByRole('button', { name, exact: true })
const tocar = (name) => (page) => botao(page, name).click()
/** O cartão da galeria também diz a frase dele. */
const cartao = (page, nome) => page.getByRole('button', { name: new RegExp(`^${nome}`) }).first()
const abrir = (nome) => (page) => cartao(page, nome).click()
/** O botão se chama como a música: quem diz o que ele faz é a dica. */
const mudarNome = (page) => page.getByTitle('Mudar o nome').click()
const aba = (name) => (page) => page.getByRole('tab', { name, exact: true }).click()
/** Na tela estreita, o que não cabe na barra fica em "Mais opções". */
const daBarra = (name) => async (page) => {
  if (!(await botao(page, name).isVisible())) await botao(page, 'Mais opções').click()
  await botao(page, name).click()
}

/** Todas as casas e todos os sons têm o tamanho do dedo, menos no celular de 320. */
async function casasDoDedo(page, cabe = 43.5) {
  if (page.viewportSize().width < 380) return
  const menor = await page
    .locator('.son-casa, .son-barra, .son-guardado, .son-trilho')
    .evaluateAll((casas) =>
      Math.min(
        ...casas.map((casa) => {
          const { width, height } = casa.getBoundingClientRect()
          return Math.min(width, height)
        }),
      ),
    )
  assert.ok(menor >= cabe, `uma casa tem ${menor} px`)
}
/** No celular, a moldura da aula deixa as oito casas com 40 de largura e 44 de altura. */
const casasDaAula = (page) => casasDoDedo(page, page.viewportSize().width < 500 ? 39.5 : 43.5)
/** O Tocar cabe na tela sem rolar no computador, até no notebook baixo. */
async function tocarAVista(page) {
  await casasDoDedo(page)
  if (page.viewportSize().width < 1100) return
  const passou = await page.evaluate(() => {
    const pe = document.querySelector('.son-transporte').getBoundingClientRect()
    const casas = [...document.querySelectorAll('.son-casa, .son-guardado')]
    const ultima = Math.max(0, ...casas.map((casa) => casa.getBoundingClientRect().bottom))
    return Math.round(Math.max(pe.bottom - innerHeight, ultima - pe.top))
  })
  assert.ok(passou <= 1, `o Tocar e as casas passam ${passou} px da dobra`)
}

/** [cena, nome da foto, faixas, toques, larguras] */
const TELAS = [
  ['cheia', 'SonGal', FAIXAS],
  ['vazia', 'SonGalVazia', FAIXAS],
  ['falha', 'SonGalNao', ['faisca', 'construtor']],
  ['aqui', 'SonGalAqui', ['explorador', 'arquiteto']],
  ['cheia', 'SonPronta', ['faisca'], abrir('Começar de uma pronta'), TRES],
  ['cheia', 'SonPronta', ['explorador'], abrir('Mudar uma pronta'), TRES],
  ['mesa', 'SonEd', FAIXAS, tocarAVista, MESA],
  ['mesa', 'SonRitmo', FAIXAS, comAba('Ritmo'), MESA],
  ['mesa', 'SonEfeitos', FAIXAS, comAba('Efeitos'), MESA],
  ['mesa', 'SonGrave', FAIXAS.slice(4), comAba('Baixo'), MESA],
  ['mesa', 'SonMix', FAIXAS.slice(5), comAba('Mixagem'), MESA],
  ['mesa', 'SonFim', FAIXAS, tocar('Pronto!'), TRES],
  ['mesa', 'SonVersoes', JOVENS, daBarra('Versões'), TRES],
  ['mesa', 'SonBaixar', JOVENS, daBarra('Baixar'), TRES],
  ['mesa', 'SonAdulto', PEQUENOS, comFim('Baixar'), TRES],
  ['mesa', 'SonNome', FAIXAS.slice(1, 3), mudarNome, [1440]],
  ['aula', 'SonAula', FAIXAS, casasDaAula, TRES],
]
function comAba(name) {
  return async (page) => {
    await aba(name)(page)
    await tocarAVista(page)
  }
}
function comFim(name) {
  return async (page) => {
    await botao(page, 'Pronto!').click()
    await botao(page, name).click()
  }
}

async function guardarNaoPerde({ novaPagina, origin }) {
  const page = await novaPagina()
  page.setDefaultTimeout(8000)
  await page.addInitScript(() => {
    const gravar = Storage.prototype.setItem
    Storage.prototype.setItem = function (chave, valor) {
      if (window.cheio && chave.startsWith('sz-sonora-v1:'))
        throw new DOMException('Sem espaço', 'QuotaExceededError')
      return gravar.call(this, chave, valor)
    }
  })
  const semEspaco = (cheio) =>
    page.evaluate((valor) => {
      window.cheio = valor
    }, cheio)
  const guardadas = () =>
    page.evaluate(() => {
      const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
      return chave ? JSON.parse(localStorage.getItem(chave)).lista.map((m) => m.nome) : []
    })
  await page.setViewportSize({ width: 1440, height: 960 })

  // Uma música nova, com nome.
  await page.goto(`${origin}/?faixa=realizador&cena=guarda`)
  await botao(page, 'Nova música').first().click()
  await page.getByRole('textbox', { name: 'Nome da música' }).fill('Minha trilha')
  await botao(page, 'Criar').click()
  await page.getByRole('button', { name: 'Dó, passo 1', exact: true }).click()

  // A versão que não coube não aparece como guardada.
  await botao(page, 'Versões').click()
  await semEspaco(true)
  await botao(page, 'Guardar esta versão').click()
  await page.getByText('Esta versão não foi guardada. Tente de novo.').waitFor()
  assert.equal(await botao(page, 'Voltar para esta').count(), 0)
  await semEspaco(false)
  await botao(page, 'Guardar esta versão').click()
  await page.getByText('Versão guardada.').waitFor()
  await page.reload()
  await page.getByRole('button', { name: 'Abrir Minha trilha' }).first().click()
  await botao(page, 'Versões').click()
  assert.equal(await botao(page, 'Voltar para esta').count(), 1)
  await page.keyboard.press('Escape')

  // Sem espaço, voltar não pode deixar a única cópia na memória para trás.
  await semEspaco(true)
  await mudarNome(page)
  await page.getByRole('textbox', { name: 'Nome da música' }).fill('Minha edição')
  await botao(page, 'Guardar').click()
  await botao(page, 'Voltar para Minhas músicas').click()
  await page.getByText('A música não foi guardada.').waitFor()
  assert.equal(await page.locator('.son-mesa').count(), 1)
  await semEspaco(false)
  await botao(page, 'Voltar para Minhas músicas').click()
  await page.getByRole('button', { name: 'Abrir Minha edição' }).first().waitFor()
  assert.deepEqual(await guardadas(), ['Minha edição'])

  // O endereço que Criar abre leva direto à música.
  const id = await page.evaluate(() => {
    const chave = Object.keys(localStorage).find((k) => k.startsWith('sz-sonora-v1:'))
    return JSON.parse(localStorage.getItem(chave)).lista[0].id
  })
  await page.goto(`${origin}/?faixa=realizador&cena=guarda&musica=${id}`)
  await page.locator('.son-mesa').waitFor()

  // Na Faísca, quem entra e sai sem pôr nenhum som não deixa uma música vazia para trás.
  await page.goto(`${origin}/?faixa=faisca&cena=vazia`)
  await page.goto(`${origin}/?faixa=faisca&cena=guarda`)
  await cartao(page, 'Fazer música').click()
  await page.locator('.son-mesa').waitFor()
  await botao(page, 'Voltar para Minhas músicas').click()
  assert.deepEqual(await guardadas(), [])
  await cartao(page, 'Fazer música').click()
  await botao(page, 'Pôr Dó').click()
  await botao(page, 'Voltar para Minhas músicas').click()
  assert.equal((await guardadas()).length, 1)
  await page.close()
}

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/sonora-browser.tsx',
    artifacts: 'sonora',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    emPartes: true,
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  async (navegador) => {
    if (!so && !soFaixa) await guardarNaoPerde(navegador)
    if (process.argv.includes('--sem-telas')) return
    await conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      aoMesmoTempo: 3,
      roteiros: TELAS.filter(([, nome]) => !so || nome === so).flatMap(
        ([cena, nome, faixas, toques, larguras]) =>
          faixas
            .filter((faixa) => !soFaixa || faixa === soFaixa)
            .map((faixa) => ({
              nome: `${nome}-${faixa}`,
              endereco: `faixa=${faixa}&cena=${cena}`,
              toques,
              larguras,
            })),
      ),
    })
  },
)
