import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// Usa a atividade do manifesto. Confere a janela da prática opcional sem alterar a aula.
const cursos = [
  ['computacao/nativo', [3, 5, 6, 10, 14]],
  ['educacao-financeira/nativo', [5, 7, 8, 9, 10, 11, 12]],
  ['matematica-olimpica/aulas', [6, 7, 8, 13, 22, 29, 30, 43, 44, 45]],
]
const falhas = []
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/praticas-browser.tsx',
    artifacts: 'praticas',
    emPartes: true,
  },
  async ({ page, origin, artifacts }) => {
    page.setDefaultTimeout(5000)
    for (const [curso, numeros] of cursos) {
      const pasta = new URL(
        '../../../docs/aulas-interativas/construtor/' + curso + '/',
        import.meta.url,
      )
      const arquivos = readdirSync(pasta)
      for (const numero of numeros) {
        const arquivo = arquivos.find(
          (n) => n.endsWith('.manifesto.json') && Number(n.match(/\d+/)?.[0]) === numero,
        )
        const aula = JSON.parse(readFileSync(new URL(arquivo, pasta), 'utf8'))
        const atividade = aula.blocks.find((b) => b.key === 'faca-voce').content.activity
        const nome = curso.split('/')[0] + '-' + numero
        await page.goto(origin)
        await page.evaluate(
          (detail) => window.dispatchEvent(new CustomEvent('pratica', { detail })),
          atividade,
        )
        const abrir = page.getByRole('button', { name: /Oficina/ })
        await abrir.click()
        const janela = page.getByRole('dialog')
        await janela.waitFor()
        await janela.locator('.oc-conteudo > :not([role="status"])').first().waitFor()
        await page.evaluate(() => document.fonts.ready)
        for (const [width, height] of [
          [1440, 900],
          [834, 1112],
          [390, 844],
          [320, 640],
        ]) {
          await page.setViewportSize({ width, height })
          await page.evaluate(
            () =>
              new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
              ),
          )
          const falha = await janela.evaluate((d) => {
            const box = d.getBoundingClientRect()
            if (
              box.left < 0 ||
              box.top < 0 ||
              box.right > innerWidth + 1 ||
              box.bottom > innerHeight + 1
            )
              return 'janela fora da tela'
            if (d.scrollWidth > d.clientWidth + 1)
              return 'rolagem lateral ' + (d.scrollWidth - d.clientWidth)
            for (const el of d.querySelectorAll('button,input')) {
              const r = el.getBoundingClientRect()
              if (r.width < 43.9 || r.height < 43.9)
                return 'alvo pequeno ' + el.outerHTML.slice(0, 95)
            }
          })
          if (falha) falhas.push([nome, width, falha])
          if (process.argv.includes('--fotos'))
            await page.screenshot({ path: join(artifacts, nome + '-' + width + '.png') })
        }
        if (nome === 'computacao-3') {
          await page.getByRole('button', { name: 'Aumentar Fileiras' }).click()
          await page.keyboard.press('Escape')
          await janela.waitFor({ state: 'hidden' })
          assert.ok(await abrir.evaluate((b) => document.activeElement === b))
          await abrir.click()
          await janela.waitFor()
          await janela.locator('.oc-conteudo > :not([role="status"])').first().waitFor()
          assert.equal(await janela.locator('output[aria-label="Fileiras"]').innerText(), '4')
        }
        await page.keyboard.press('Escape')
        await janela.waitFor({ state: 'hidden' })
        console.log(nome)
      }
    }
  },
)
assert.deepEqual(falhas, [])
