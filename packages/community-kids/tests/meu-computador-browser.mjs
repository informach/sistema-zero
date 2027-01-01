import assert from 'node:assert/strict'
import { conferirTelas } from './fixtures/conferir-telas.mjs'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * A página do Meu Computador nas sete faixas, no Chromium: o alto igual ao das outras ferramentas, a
 * mesa inteira na tela e um programa aberto. `--fotos` guarda tudo em
 * `.cache/fase1-familias/meu-computador/`; `--faixa=faisca` roda uma faixa.
 */
const soFaixa = process.argv.find((arg) => arg.startsWith('--faixa='))?.split('=')[1]
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]

const alto = (page) => page.locator('.kz-alto-do-pc').boundingBox()
/** A plaquinha, o Voltar e os Apoios ficam numa linha só, e o computador cabe embaixo dela. */
async function conferirAlto(page) {
  const caixas = await Promise.all(
    ['Voltar para Criar', 'Apoios'].map((nome) =>
      page
        .locator('.kz-alto-do-pc')
        .getByLabel(nome)
        .or(page.getByText(nome))
        .first()
        .boundingBox(),
    ),
  )
  const placa = await page.locator('.kz-alto-do-pc .kz-placa').boundingBox()
  for (const caixa of caixas)
    assert.ok(
      caixa && caixa.y < placa.y + placa.height && caixa.y + caixa.height > placa.y,
      'o alto quebrou em duas linhas',
    )
  const pagina = page.viewportSize()
  if (pagina.height < 760) return
  const pc = await page.locator('.kz-computador').boundingBox()
  assert.ok(pc.y + pc.height <= pagina.height, 'o computador passou da altura da tela')
}
/** Abrir um programa não muda o computador de lugar. */
async function abrirDigitacao(page) {
  await page.evaluate(() => document.fonts.ready)
  const antes = await alto(page)
  const barra = page.locator('.kz-barra-do-pc')
  const y = await barra.evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY)
  await page.getByRole('button', { name: 'Digitação', exact: true }).first().click()
  await page.getByRole('button', { name: /^(Começar|Retomar) treino$/ }).waitFor()
  const depois = await alto(page)
  const fim = await barra.evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY)
  assert.ok(Math.abs(y - fim) < 1, 'o programa empurrou a barra para baixo')
  assert.ok(
    Math.abs(antes.height - depois.height) < 2,
    `o alto mudou de altura de ${antes.height} para ${depois.height}`,
  )
  await conferirAlto(page)
}

// No celular, conferir só o tamanho da página não detecta uma mão atrás do alto da janela
// ou uma tecla encoberta pela folha. Verifique o recorte e o ponto de toque.
async function conferirGuia(page) {
  const visiveis = await page.locator('.kz-programa__dentro').evaluate(async (area) => {
    // O balão da dica muda de altura. O ResizeObserver ajusta a rolagem
    // em mais de um quadro. Exigir dois quadros inteiros, sem mudar o recorte.
    function contar() {
      const janela = area.getBoundingClientRect()
      const itens = area.querySelectorAll(
        '.kz-dig-mao, .kz-dig-frase, button[data-da-vez]:not([data-tecla="Shift"])',
      )
      return [...itens].filter((item) => {
        const r = item.getBoundingClientRect()
        const centro = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        return r.top >= janela.top && r.bottom <= janela.bottom && item.contains(centro)
      }).length
    }
    const limite = performance.now() + 500
    let anterior = 0
    do {
      await new Promise(requestAnimationFrame)
      const agora = contar()
      if (agora === 4 && anterior === 4) return agora
      anterior = agora
    } while (performance.now() < limite)
    return 0
  })
  assert.equal(visiveis, 4, 'a janela precisa mostrar as duas mãos, a frase e a tecla')
}

async function iniciarRodada(page) {
  await abrirDigitacao(page)
  await page.getByRole('button', { name: /^(Começar|Retomar) treino$/ }).click()
}

async function treinarDigitacao(page) {
  await iniciarRodada(page)
  await page.locator('.kz-dig-frase:visible').waitFor()
  await page.keyboard.press('q')
  await page.locator('.kz-balao__caixa[data-resposta="quase"]').waitFor()
  await conferirGuia(page)
  await page.getByRole('button', { name: 'Dica', exact: true }).click()
  await page.locator('.kz-balao__caixa[data-resposta="dica"]').waitFor()
  await conferirGuia(page)
}

async function avancarComEnter(page) {
  await iniciarRodada(page)
  const frase = page.locator('.kz-dig-frase:visible')
  await frase.waitFor()
  const texto = await frase.getAttribute('aria-label')
  await page.keyboard.type(texto)
  const proxima = page.locator('.kz-pe-no-programa [data-avanco-digitacao]:focus')
  await proxima.waitFor({ timeout: 4000 })
  assert.match(await proxima.evaluate((b) => getComputedStyle(b, '::after').content), /Enter/)
  assert.ok(await proxima.evaluate((b) => b.scrollWidth <= b.clientWidth + 1))
  assert.ok(
    await proxima.evaluate((botao) => {
      const r = botao.getBoundingClientRect()
      return botao.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
    }),
    'a folha não pode cobrir o próximo passo',
  )
  await page.keyboard.press('Enter')
  await page.locator('.kz-dig:not([data-fim]):visible').waitFor({ timeout: 4000 })
  const seguinte = await frase.getAttribute('aria-label')
  assert.notEqual(seguinte, texto)
  await page.keyboard.type(seguinte[0])
  assert.equal(await frase.locator('.kz-dig-letra[data-estado="feita"]:visible').count(), 1)
}

async function abrirPessoal(page, nome) {
  await page.getByRole('button', { name: 'Programas', exact: true }).click()
  await page.locator('.kz-programas--menu').getByRole('button', { name: nome, exact: true }).click()
}
async function conferirPlanilha(page) {
  await abrirPessoal(page, 'Planilha')
  const cabecalho = page.locator('.kz-pc-tabela th, .kz-suite .kz-suite-board th').first()
  await cabecalho.waitFor()
  await page.evaluate(() => document.fonts.ready)
  const fixo = await cabecalho.evaluate(async (th) => {
    const grade = th.closest('.kz-pc-tabela, .kz-suite .kz-suite-board')
    const texto = document.createRange()
    texto.selectNodeContents(th)
    if (texto.getClientRects().length !== 1) return false
    th.scrollIntoView({ block: 'center' })
    grade.scrollLeft = grade.scrollWidth
    grade.scrollTop = grade.scrollHeight
    await new Promise(requestAnimationFrame)
    const r = th.getBoundingClientRect()
    return th.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
  })
  assert.ok(fixo, 'o nome da coluna precisa ficar inteiro e visível durante a rolagem')
  if (page.viewportSize().width === 1440 && (await page.locator('.kz-suite-board').count())) {
    for (const [celula, valor] of [
      ['A1', 'Item'],
      ['B1', 'Valor'],
      ['A2', 'Papel'],
      ['B2', '25'],
      ['A3', 'Tintas'],
      ['B3', '32'],
      ['A4', 'Total'],
      ['B4', '=SOMA(B2:B3)'],
    ]) {
      await page.locator(`[data-id="${celula}"]`).click()
      await page.keyboard.type(valor)
      await page.keyboard.press('Enter')
    }
    assert.equal(await page.locator('[data-id="B4"]').textContent(), '57')
    await page.getByRole('button', { name: 'Gráfico', exact: true }).click()
    assert.equal(await page.locator('.kz-suite-bar').count(), 2)
    assert.equal(await page.locator('.kz-suite-sum h2').textContent(), '57')
  }
}
async function conferirGeometria(page) {
  await abrirPessoal(page, 'Geometria')
  const letras = page.locator('.kz-plano text')
  await letras.first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  const alturas = await letras.evaluateAll((ns) => ns.map((n) => n.getBBox().height))
  assert.ok(
    alturas.length >= 3 && alturas.every((h) => h > 0 && h < 2),
    'os rótulos dos vértices devem caber na malha de 16 × 12',
  )
}
async function encerrarSlides(page) {
  await abrirPessoal(page, 'Slides')
  await page.getByLabel('Título do slide').fill('Meu projeto')
  await page.getByRole('button', { name: 'Apresentar', exact: true }).click()
  await page.getByRole('button', { name: 'Encerrar', exact: true }).click()
  await page.getByLabel('Título do slide').waitFor()
  assert.equal(await page.getByLabel('Título do slide').inputValue(), 'Meu projeto')
}
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/meu-computador-browser.tsx',
    artifacts: 'meu-computador',
    sessionId: '00000000-0000-4000-8000-0000000000aa',
    api: (_req, _url, send) => send({ error: { code: 'NOT_USED' } }, 404),
  },
  (navegador) =>
    conferirTelas(navegador, {
      fotos: process.argv.includes('--fotos'),
      aoMesmoTempo: 3,
      roteiros: FAIXAS.filter((faixa) => !soFaixa || faixa === soFaixa).flatMap((faixa) => [
        ...(FAIXAS.indexOf(faixa) >= 3
          ? [
              {
                nome: `PcPlanilha-${faixa}`,
                endereco: `faixa=${faixa}`,
                toques: conferirPlanilha,
                larguras: [1440, 834, 390, '320x568'],
              },
              {
                nome: `PcGeometria-${faixa}`,
                endereco: `faixa=${faixa}`,
                toques: conferirGeometria,
                larguras: [1440, 834, 390, '320x568'],
              },
            ]
          : []),
        ...(FAIXAS.indexOf(faixa) >= 2
          ? [
              {
                nome: `PcSlides-${faixa}`,
                endereco: `faixa=${faixa}`,
                toques: encerrarSlides,
                larguras: [1440, 390],
              },
            ]
          : []),
        {
          nome: `PcMesa-${faixa}`,
          endereco: `faixa=${faixa}`,
          toques: conferirAlto,
          larguras: [1440, '1366x650', 834, 390, 320],
        },
        {
          nome: `PcAberto-${faixa}`,
          endereco: `faixa=${faixa}`,
          toques: abrirDigitacao,
          larguras: [1440, 390],
        },
        {
          nome: `PcEnter-${faixa}`,
          endereco: `faixa=${faixa}`,
          toques: avancarComEnter,
          larguras: [1366, 390, '320x568'],
        },
        {
          nome: `PcTeclado-${faixa}`,
          endereco: `faixa=${faixa}`,
          toques: treinarDigitacao,
          larguras: [390, '360x740', '320x568'],
        },
      ]),
    }),
)
