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
  if (pagina.width < 1000) return
  const pc = await page.locator('.kz-computador').boundingBox()
  assert.ok(pc.y + pc.height <= pagina.height, 'o computador passou da altura da tela')
}
/** Abrir um programa não muda o computador de lugar. */
async function abrirDigitacao(page) {
  const antes = await alto(page)
  await page.getByRole('button', { name: 'Digitação', exact: true }).first().click()
  await page.locator('.kz-programa').first().waitFor()
  const depois = await alto(page)
  assert.ok(Math.abs(antes.height - depois.height) < 1, 'o alto mudou de altura')
  await conferirAlto(page)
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
      ]),
    }),
)
