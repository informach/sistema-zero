import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Conheça a aula (11/12/2026) no Chromium de verdade: os cinco temas, nos três jeitos (Faísca,
 * Explorador e adulto), em duas larguras. Em cada passo o destaque precisa cair em cima do
 * controle real, o gesto real precisa ser reconhecido e o fim grava o tema feito.
 */
const temas = (process.env.CONHECA_TEMAS ?? 'video,experiencia,jogo,estudio,botoes').split(',')
const bandas = (process.env.CONHECA_BANDAS ?? 'faisca,explorador,realizador').split(',')
const larguras = [1440, 1180]
const registros = []

const alvos = {
  'video-tela-cheia': (page) => page.getByRole('button', { name: 'Tela cheia', exact: true }),
  'video-sair-tela-cheia': (page) =>
    page.getByRole('button', { name: 'Sair da tela cheia', exact: true }),
  'experiencia-ampliar': (page) => page.getByRole('button', { name: 'Ampliar experiência' }),
  'experiencia-descobrir': (page) => page.locator('[data-estrela]'),
  'experiencia-voltar': (page) => page.getByRole('button', { name: 'Voltar à aula' }),
  'jogo-ampliar': (page) => page.getByRole('button', { name: 'Ampliar jogo' }),
  'jogo-video-maior': (page) => page.locator('.sz-lesson-video-float-size'),
  'jogo-voltar': (page) => page.getByRole('button', { name: 'Voltar à aula' }),
  'editor-expandir': (page) => page.getByRole('button', { name: 'Expandir', exact: true }),
  'editor-mexer': (page) => page.locator('[data-blocos]'),
  'editor-reduzir': (page) => page.getByRole('button', { name: 'Reduzir', exact: true }),
  divisoria: (page) => page.getByRole('separator', { name: 'Mudar o tamanho dos dois lados' }),
  ajuda: (page) => page.locator('.sz-lesson-nav-help'),
}
const semDestaque = new Set(['experiencia-descobrir', 'editor-mexer'])

await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/conheca-browser.tsx',
    artifacts: 'conheca',
    sessionId: '44444444-4444-4444-8444-444444444444',
    async api(_req, _url, send) {
      return send({ error: { code: 'UNSUPPORTED_VISUAL_FIXTURE_ROUTE' } }, 404)
    },
  },
  async ({ page, origin, artifacts }) => {
    for (const largura of larguras) {
      await page.setViewportSize({ width: largura, height: 900 })
      for (const banda of bandas) {
        for (const tema of temas) {
          await page.goto(`${origin}/?band=${banda}&tema=${tema}`)
          await page.locator('main[data-ready]').waitFor()
          await page.getByRole('button', { name: 'Começar' }).click()
          const tour = page.locator('[data-sz-conheca]')
          await tour.waitFor()
          const passos = []
          for (let volta = 0; volta < 8; volta++) {
            await page.waitForFunction(() => {
              const fase = document.querySelector('[data-sz-conheca]')?.getAttribute('data-fase')
              return fase !== undefined && fase !== 'isso'
            })
            const fase = await tour.getAttribute('data-fase')
            const alvo = await tour.getAttribute('data-alvo')
            if (fase === 'fim') break
            passos.push(alvo)
            if (process.env.CONHECA_DEBUG)
              console.log(
                'passo',
                alvo,
                await page.evaluate(() => ({
                  cena: !!document.querySelector('.sz-scene-workspace--expanded'),
                  medidor: document.querySelector('[role=meter]')?.getAttribute('aria-label'),
                })),
              )
            const controle = alvos[alvo]?.(page)
            assert.ok(controle, `passo sem gesto conhecido: ${alvo}`)
            if (!semDestaque.has(alvo)) {
              // O destaque cai em cima do controle de verdade.
              await page.waitForTimeout(120)
              const anel = await page.locator('.sz-conheca-anel').boundingBox()
              const caixa = await controle.first().boundingBox()
              assert.ok(anel && caixa, `${banda}/${tema}/${alvo}: sem destaque ou sem controle`)
              const cx = caixa.x + caixa.width / 2
              const cy = caixa.y + caixa.height / 2
              assert.ok(
                cx > anel.x && cx < anel.x + anel.width && cy > anel.y && cy < anel.y + anel.height,
                `${banda}/${tema}/${alvo}: o destaque não está em cima do controle`,
              )
            }
            if (volta === 0)
              await page.screenshot({
                path: join(artifacts, `${largura}-${banda}-${tema}.png`),
              })
            if (alvo === 'divisoria') {
              const caixa = await controle.boundingBox()
              await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2)
              await page.mouse.down()
              await page.mouse.move(caixa.x + caixa.width / 2 + 120, caixa.y + caixa.height / 2, {
                steps: 6,
              })
              await page.mouse.up()
            } else await controle.first().click()
            await page.waitForFunction((antes) => {
              // A experiência muda de lugar (tela cheia, atividade ampliada): espera ela voltar.
              const t = document.querySelector('[data-sz-conheca]')
              return (
                !!t &&
                (t.getAttribute('data-fase') !== 'passo' || t.getAttribute('data-alvo') !== antes)
              )
            }, alvo)
          }
          assert.equal(
            await tour.getAttribute('data-fase'),
            'fim',
            `${banda}/${tema}: não chegou ao fim`,
          )
          await page.screenshot({ path: join(artifacts, `${largura}-${banda}-${tema}-fim.png`) })
          const salvos = await page.evaluate(() => window.__salvos)
          assert.deepEqual(
            salvos,
            [{ blockId: 'conheca', answers: { conheca: tema } }],
            `${banda}/${tema}: o tema feito não foi gravado`,
          )
          registros.push({ largura, banda, tema, passos })
        }
      }
    }
    writeFileSync(join(artifacts, 'resumo.json'), JSON.stringify(registros, null, 2))
  },
)
console.log(`Conheça a aula: ${registros.length} combinações conferidas.`)
