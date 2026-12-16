import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

/**
 * Fotos da apresentação da Faísca (proposta visual de 11/12/2026) para conferir ao lado das
 * pranchas do canvas: as telas da plataforma no computador (1440), no tablet deitado (1180) e no
 * tablet em pé (820), além dos celulares375/320. Confere controles recortados por ancestrais e
 * sobreposição dos adesivos. Componentes, CSS e fontes reais; o transporte é controlado.
 * Uso: `node packages/community-kids/tests/faisca-visual-browser.mjs [rota...]`.
 */
const only = process.argv.slice(2)
const telas = [
  ['inicio-retomar', '/?band=faisca&state=resume'],
  ['inicio-primeira-vez', '/?band=faisca&state=start'],
  ['inicio-rever', '/?band=faisca&state=review'],
  ['aprender', '/trilhas?band=faisca'],
  ['curso', '/curso?band=faisca'],
  ['criar', '/criar?band=faisca'],
  ['criar-primeira-vez', '/criar?band=faisca&state=start'],
  ['criar-erro', '/criar?band=faisca&state=erro'],
  ['criar-adulto', '/criar?band=faisca&state=adulto'],
  ['espaco', '/espaco?band=faisca'],
  ['aula-isso', '/aula?band=faisca&state=isso'],
  ['aula-quase', '/aula?band=faisca&state=quase'],
  ['aula-fim', '/aula?band=faisca&state=fim'],
  ['estados-espera', '/estados?band=faisca&state=espera'],
  ['estados-aula', '/estados?band=faisca&state=aula'],
  ['estados-demorando', '/estados?band=faisca&state=demorando'],
  ['estados-nao-abriu', '/estados?band=faisca&state=nao-abriu'],
  ['estados-pedaco', '/estados?band=faisca&state=pedaco'],
  ['estados-vazio', '/estados?band=faisca&state=vazio'],
  ['estados-vazio-galeria', '/estados?band=faisca&state=vazio-galeria'],
].filter(([nome]) => !only.length || only.some((o) => nome.includes(o)))
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/kids-platform-browser.tsx',
    artifacts: 'faisca-visual',
    sessionId: '33333333-3333-4333-8333-333333333333',
    async api(_req, url, send) {
      if (url.pathname === '/api/members/teacher-threads/unread-count') return send({ count: 0 })
      return send({ error: { code: 'UNSUPPORTED_VISUAL_FIXTURE_ROUTE' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    for (const width of [1440, 1180, 820, 375, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      for (const [nome, rota] of telas) {
        await page.goto(`${origin}${rota}`)
        await page.locator('main[data-ready]').waitFor()
        await assertFonts()
        // A espera diz que está demorando aos 8 s (`ESPERA_DEMORANDO_MS`).
        if (nome === 'estados-demorando')
          await page.locator('[data-faisca-estado="demorando"]').waitFor({ timeout: 15_000 })
        await page
          .locator('main img')
          .evaluateAll((images) => Promise.all(images.map((image) => image.decode())))
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
        assert.equal(overflow, false, `${nome}/${width}: horizontal overflow`)
        const clippedControls = await page.locator('main a, main button').evaluateAll((controls) =>
          controls.flatMap((control) => {
            const bounds = control.getBoundingClientRect()
            if (
              !bounds.width ||
              !bounds.height ||
              getComputedStyle(control).visibility === 'hidden'
            )
              return []
            let ancestor = control.parentElement
            while (ancestor) {
              if (['hidden', 'clip'].includes(getComputedStyle(ancestor).overflowX)) {
                const clip = ancestor.getBoundingClientRect()
                if (bounds.left < clip.left - 1 || bounds.right > clip.right + 1)
                  return [
                    {
                      text: control.textContent?.trim(),
                      left: bounds.left,
                      right: bounds.right,
                      clipLeft: clip.left,
                      clipRight: clip.right,
                    },
                  ]
              }
              ancestor = ancestor.parentElement
            }
            return []
          }),
        )
        assert.deepEqual(clippedControls, [], `${nome}/${width}: clipped controls`)
        if (nome === 'espaco') {
          const overlaps = await page
            .locator('section[aria-labelledby="faisca-adesivos"] li > span:first-child')
            .evaluateAll((stickers) =>
              stickers.flatMap((sticker, index) => {
                const a = sticker.getBoundingClientRect()
                return stickers.slice(index + 1).flatMap((other, otherIndex) => {
                  const b = other.getBoundingClientRect()
                  return a.left < b.right &&
                    a.right > b.left &&
                    a.top < b.bottom &&
                    a.bottom > b.top
                    ? [{ first: index, second: index + otherIndex + 1 }]
                    : []
                })
              }),
            )
          assert.deepEqual(overlaps, [], `espaco/${width}: overlapping stickers`)
        }
        await page.screenshot({
          path: join(artifacts, `${nome}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
        if (nome === 'criar' && width === 1440) {
          await page.goto(`${origin}/ajuda?band=faisca`)
          await page.getByRole('button', { name: 'Chamar um adulto' }).click()
          await page.getByRole('dialog').waitFor()
          await page.screenshot({ path: join(artifacts, 'chame-um-adulto-1440.png') })
        }
      }
    }
  },
)
