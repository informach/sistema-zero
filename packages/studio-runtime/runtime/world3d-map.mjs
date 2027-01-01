// A foto do mundo do Mundo 3D para a sala online (23/12/2026). O Worker já conferiu o pedido; aqui o
// documento da foto (o MESMO do laboratório: o motor, o script confiável da foto e o código da
// criança com o `mp` local) roda num Chromium sem internet, dentro de um quadro com
// `sandbox="allow-scripts"` (origem opaca) desta página própria, como o quadro escondido do
// laboratório (`labWorldCapture.ts`).
//
// - A primeira mensagem do quadro com o nonce entrega a porta, e só ela vale: o script confiável
//   roda antes do código da criança, e a criança não alcança nem a porta nem esta página.
// - Toda rede é bloqueada; só os módulos oficiais do `three` saem da imagem, como no `/v1/check`.
// - O relatório (`world3d-result.json`) é `{ ok: true, map }` ou `{ ok: false, code }` com
//   `webgl`, `engine` ou `pending` (o mundo não ficou pronto no prazo). Quem assina é o Worker.
// - MP-44 (31/12/2026), `mode: 'pro'`: o Mundo 3D do Pro que o Vite compilou no contêiner. Os
//   arquivos de `dist/` são servidos nesta origem e o quadro (o mesmo `sandbox="allow-scripts"`,
//   origem opaca) abre o `index.html` deles pelo endereço, como o jogo compilado abre no editor.

import fs from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { createImageThreeModuleResolver } from './check-javascript-modules.mjs'

/** O tipo da primeira mensagem do quadro (`LAB_WORLD_CAPTURE_MESSAGE` do Estúdio). */
export const WORLD_CAPTURE_MESSAGE = 'sz-multiplayer-lab-world-photo'
const ORIGIN = 'https://studio-world.invalid'

/** Os tipos dos arquivos que o Vite gera (o mesmo mapa do `/v1/check` do Pro). */
const TYPES = {
  html: 'text/html',
  js: 'text/javascript',
  mjs: 'text/javascript',
  css: 'text/css',
  json: 'application/json',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  bin: 'application/octet-stream',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  wasm: 'application/wasm',
}

/** O que o Vite gerou, com o mesmo teto do `/v1/check` do Pro. */
export async function compiledResources(dist) {
  const resources = new Map()
  let total = 0
  const walk = async (dir) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.isFile()) {
        const bytes = await fs.readFile(full)
        total += bytes.length
        if (total > 40_000_000 || resources.size >= 400)
          throw new Error('O jogo compilado ficou grande demais para a foto.')
        const rel = `/${path.relative(dist, full).split(path.sep).join('/')}`
        resources.set(rel, {
          bytes,
          type: TYPES[rel.split('.').at(-1)?.toLowerCase() ?? ''] ?? 'application/octet-stream',
        })
      }
    }
  }
  await walk(dist)
  if (!resources.has('/index.html')) throw new Error('O Vite não gerou o index.html.')
  return resources
}

/**
 * A página de cima: só ela recebe a porta e guarda a resposta num nome que o quadro não alcança.
 * `compiled`: o quadro abre o `index.html` compilado pelo endereço (os módulos dele vêm desta
 * origem); senão, o documento da foto em `srcdoc`.
 */
export function worldHostPage(nonce, compiled = false) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Foto do mundo</title></head><body style="margin:0"><script>
(function () {
  var token = ${JSON.stringify(nonce)};
  var type = ${JSON.stringify(WORLD_CAPTURE_MESSAGE)};
  var done = false;
  function report(value) { if (done) return; done = true; window.__szWorldPhoto = value; }
  var compiled = ${JSON.stringify(compiled)};
  (compiled ? Promise.resolve('') : fetch('/world.html').then(function (response) { return response.text(); })).then(function (doc) {
    var frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:0;top:0;width:640px;height:480px;border:0;opacity:0;pointer-events:none';
    var port = null;
    window.addEventListener('message', function (event) {
      if (port || event.source !== frame.contentWindow) return;
      var data = event.data;
      if (!data || data.type !== type || data.token !== token) return;
      var received = event.ports && event.ports[0];
      if (!received) return;
      port = received;
      port.onmessage = function (reply) {
        var answer = reply.data;
        if (answer && answer.ok === true && answer.map && typeof answer.map === 'object')
          report({ ok: true, map: answer.map });
        else if (answer && answer.code === 'webgl') report({ ok: false, code: 'webgl' });
        else report({ ok: false, code: 'engine' });
      };
    });
    if (compiled) frame.src = '/index.html';
    else frame.srcdoc = doc;
    document.body.appendChild(frame);
  }, function () { report({ ok: false, code: 'engine' }); });
})();
</script></body></html>`
}

async function main() {
  const root = process.cwd()
  const options = JSON.parse(await fs.readFile(path.join(root, 'world3d-options.json'), 'utf8'))
  const nonce = String(options.nonce ?? '')
  if (!/^[0-9a-f]{32}$/.test(nonce)) throw new Error('Nonce inválido.')
  const worldReadyMs = Number(options.worldReadyMs) || 60_000
  const deadline = setTimeout(() => {
    console.error('WORLD3D_MAP_TIMEOUT')
    process.exit(1)
  }, Number(options.deadlineMs) || 70_000)
  const compiled = options.mode === 'pro'
  const resources = compiled
    ? await compiledResources(path.join(root, 'dist'))
    : new Map([
        [
          '/world.html',
          { bytes: await fs.readFile(path.join(root, 'world.html')), type: 'text/html' },
        ],
      ])
  // A página de cima fica num endereço que o Vite não gera (o `index.html` compilado é o do quadro).
  const HOST = '/__sz-world-host.html'
  resources.set(HOST, { bytes: Buffer.from(worldHostPage(nonce, compiled)), type: 'text/html' })
  let officialModules
  const browser = await chromium.launch({
    headless: true,
    timeout: 15_000,
    // Com os quadros `sandbox` em processo próprio (o padrão do Chromium), os pedidos do quadro da
    // foto não passam pelo `context.route` do Playwright: sairiam para a rede e o `three` oficial
    // não chegaria. Sem essa separação de processo, o quadro continua com origem opaca (a criança
    // não alcança esta página) e todo pedido dele passa pela rota abaixo.
    args: ['--disable-features=IsolateSandboxedIframes'],
    ...(process.env.SZ_CHECK_CHROMIUM ? { executablePath: process.env.SZ_CHECK_CHROMIUM } : {}),
  })
  let result
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 640 },
      // A foto lê o mundo, não pixels: menos pixels no WebGL por software.
      deviceScaleFactor: 0.25,
      acceptDownloads: false,
      serviceWorkers: 'block',
    })
    await context.routeWebSocket('**/*', (socket) => socket.close())
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      const file =
        url.origin === ORIGIN && ['GET', 'HEAD'].includes(route.request().method())
          ? resources.get(url.pathname)
          : undefined
      if (file) {
        await route.fulfill({
          status: 200,
          body: file.bytes,
          headers: { 'Content-Type': file.type, 'Cache-Control': 'no-store' },
        })
        return
      }
      if (url.origin === 'https://esm.sh' && url.pathname.startsWith('/three@')) {
        officialModules ??= createImageThreeModuleResolver()
        const module = await (await officialModules)(url).catch(() => null)
        if (module?.bytes) {
          await route.fulfill({
            status: 200,
            body: module.bytes,
            headers: { 'Content-Type': module.type, 'Cache-Control': 'no-store' },
          })
          return
        }
      }
      await route.abort('blockedbyclient')
    })
    const page = await context.newPage()
    page.on('dialog', (dialog) => void dialog.dismiss())
    context.on('page', (popup) => void popup.close())
    await page.goto(`${ORIGIN}${HOST}`, { waitUntil: 'domcontentloaded', timeout: 15_000 })
    try {
      await page.waitForFunction(() => window.__szWorldPhoto, undefined, {
        timeout: worldReadyMs,
        polling: 250,
      })
      result = await page.evaluate(() => window.__szWorldPhoto)
    } catch (error) {
      if (!String(error?.name ?? '').includes('Timeout')) throw error
      result = { ok: false, code: 'pending' }
    }
  } finally {
    await browser.close().catch(() => undefined)
    clearTimeout(deadline)
  }
  await fs.writeFile(path.join(root, 'world3d-result.json'), JSON.stringify(result))
}

if (import.meta.main ?? process.argv[1]?.endsWith('world3d-map.mjs'))
  await main().catch((error) => {
    console.error(`WORLD3D_MAP_FAILED: ${String(error?.message ?? error).slice(0, 2000)}`)
    process.exitCode = 1
  })
