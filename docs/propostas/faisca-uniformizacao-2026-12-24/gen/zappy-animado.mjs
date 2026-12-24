/** Grava as animações oficiais do Edi SVG (Zappy e baú) em quadros; `zappy-animado.py` monta os webp animados. */
import { createRequire } from 'node:module'; import http from 'node:http'; import { readFileSync, readdirSync, mkdirSync } from 'node:fs'
const R = new URL('../../../../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), E = R + 'packages/edisvg/'
const { chromium } = createRequire(R + 'packages/funnel/package.json')('playwright')
const s = http.createServer((q, r) => { let c; try { c = readFileSync(E + q.url.slice(1)) } catch { c = null } r.writeHead(200, { 'content-type': !c ? 'text/html' : q.url.endsWith('mjs') ? 'text/javascript' : 'application/json' }).end(c ?? '<body>') }).listen(0)
const O = process.argv[2], b = await chromium.launch(); mkdirSync(O, { recursive: true })
await Promise.all(readdirSync(E + 'assets').filter((f) => f.includes('.edi-animation')).map(async (f) => {
  const n = f.split('.')[0], p = await b.newPage({ viewport: { width: 300, height: 300 } })
  await p.goto(`http://127.0.0.1:${s.address().port}/x.html`)
  await p.evaluate(async (f) => {
    document.body.style.cssText = 'margin:0;background:transparent'
    document.body.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" id="a" style="width:300px;height:300px;display:block"></svg>'
    const { mountWebAnimation } = await import('/vendor/edi-web-player.mjs')
    const c = await (await fetch('/assets/' + f)).json()
    window.h = await mountWebAnimation(document.querySelector('#a'), c, { autoplay: false, respectReducedMotion: false, pauseOffscreen: false })
    if (f.startsWith('speaking')) window.h.setInputs({ falando: true })
    window.h.advance(0)
  }, f).catch((e) => console.log(n, e.message.slice(0, 300)))
  for (let i = 0; i < 64; i++) { await p.screenshot({ path: `${O}/${n}-${String(i).padStart(2, '0')}.png`, omitBackground: true }); await p.evaluate(() => window.h.advance(1 / 12.5)) }
  console.log(n)
}))
await b.close(); s.close()
