import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import fs from 'node:fs/promises'
import { resolve } from 'node:path'

/** Qualify the actual downloaded gallery files through the existing loader, constructor and preview. */
export async function proveExamples(items, root) {
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  const nativeFetch = globalThis.fetch.bind(globalThis)
  const require = createRequire(new URL('../../packages/studio/package.json', import.meta.url))
  const { GlobalRegistrator } = require('@happy-dom/global-registrator')
  GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
  const { ensureBlocklyInitialized } = await import('../../packages/studio/src/blockly/setup')
  const { registerExtensionBlocks } = await import('../../packages/studio/src/blockly/blocks')
  const { gameThreeDBlocks } = await import('../../packages/studio/src/official-extensions/game-3d/blocks')
  ensureBlocklyInitialized()
  registerExtensionBlocks(gameThreeDBlocks)
  const { carregarArquivoDoExemplo } = await import('../../packages/studio/src/examples/bigExamples')
  const { buildProjectFromKitEntry } = await import('../../packages/studio/src/projects/KitGallery')
  const { gravarDocumentosDoMotor } = await import('../../packages/studio/playground/cenarios-integration/documentos-do-motor')
  const { servirPasta } = await import('../../packages/studio/e2e/helpers/servirPasta')
  const { chromium } = require('playwright-core')
  const sharp = require('sharp')
  const server = await servirPasta(resolve(root))
  const browser = await chromium.launch({ headless: true })
  const proofs = []
  let stage = 'gallery-load'
  let currentItem = null
  try {
    for (const item of items) {
      currentItem = item.id
      stage = 'gallery-load'
      const loaded = await carregarArquivoDoExemplo(server.base + '/files', {
        caminho: item.path, sha256: item.sha256, bytes: item.bytes,
      }, nativeFetch)
      stage = 'gallery-construction'
      const project = buildProjectFromKitEntry({ key: item.id, name: item.name,
        description: '', experience: 'game', emoji: '🎮', ...loaded })
      const assetsHash = createHash('sha256').update(JSON.stringify(loaded.assets)).digest('hex')
      assert.equal(createHash('sha256').update(JSON.stringify(project.assets)).digest('hex'), assetsHash)
      assert.ok(project.installedExtensions.some(extension => extension.id === 'game-3d'))
      stage = 'strict-reopening'
      await gravarDocumentosDoMotor(resolve(root, 'pages'), item.id, project)
      const context = await browser.newContext({ viewport: { width: 960, height: 600 } })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('console', message => { if (message.type() === 'error' && !message.location().url?.endsWith('/favicon.ico')) errors.push(message.text()) })
      await page.addInitScript(() => {
        window.__ct04Draws = 0
        for (const constructor of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
          if (!constructor) continue
          for (const name of ['drawArrays', 'drawElements']) {
            const original = constructor.prototype[name]
            constructor.prototype[name] = function (...args) {
              window.__ct04Draws++
              return original.apply(this, args)
            }
          }
        }
      })
      try {
        stage = 'browser-preview'
        await page.goto(server.base + '/pages/' + item.id + '.html')
        await page.waitForFunction(() => window.__ct04Draws >= 20, undefined, { timeout: 90000 })
        await page.waitForTimeout(1500)
        const image = await page.screenshot()
        const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true })
        const colors = new Set()
        for (let y = 0; y < info.height; y += 8) for (let x = 0; x < info.width; x += 8) {
          const offset = (y * info.width + x) * info.channels
          colors.add(data.subarray(offset, offset + 3).toString('hex'))
        }
        assert.ok(colors.size > 16, 'Preview is visually empty or has no rendered world')
        assert.deepEqual(errors, [])
        await fs.writeFile(resolve(root, item.id + '.png'), image)
        const drawCalls = await page.evaluate(() => window.__ct04Draws)
        proofs.push({ id: item.id, sourceHash: item.sha256, assetsHash, drawCalls,
          sampledColors: colors.size, browser: browser.version(), errors,
          loader: 'carregarArquivoDoExemplo', constructor: 'buildProjectFromKitEntry',
          reopening: 'gravarDocumentosDoMotor/prepareEditableStudioProject',
          performanceQualifiedHere: false, physicalDevice: false })
      } catch (error) {
        await fs.writeFile(resolve(root, item.id + '-error.json'), JSON.stringify({ message: String(error), errors }, null, 2) + '\n')
        throw error
      } finally { await context.close() }
    }
    return proofs
  } catch (error) {
    await fs.writeFile(resolve(root, 'gallery-error.json'), JSON.stringify({ stage, item: currentItem, name: error?.name, message: String(error), stack: error?.stack }, null, 2) + '\n')
    throw error
  } finally { await browser.close(); await server.fechar() }
}
