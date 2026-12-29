/** Acha palavra partida no meio e texto cortado nas pranchas montadas. node gen/palavras.mjs [faixas] */
import { createRequire } from 'node:module'; import { existsSync, readFileSync, readdirSync } from 'node:fs'; import http from 'node:http'; import { fileURLToPath } from 'node:url'
import { T, TELAS, TODAS } from './base.mjs'; import { carrega } from './carrega.mjs'
await carrega()
const R = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/'), W = Object.fromEntries(TELAS.map((t) => [t.arq, t.w])), fx = process.argv[2]?.split(',') ?? [...TODAS, 'familia', 'equipe']
const TP = { html: 'text/html; charset=utf-8', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = u.includes('/_blob/') ? T.ARQ[u.split('/_blob/')[1]] : R + 'out' + u; if (!p || !existsSync(p)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': TP[p.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }).end(readFileSync(p)) }).listen(0)
const { chromium } = createRequire(R + '../../../packages/funnel/package.json')('playwright'), b = await chromium.launch(), cx = await b.newContext()
const fila = fx.flatMap((f) => readdirSync(`${R}out/${f}/project`).filter((a) => a.endsWith('.dc.html')).map((a) => [f, a.slice(0, -8)])), tot = fila.length; let ruins = 0
await Promise.all(Array.from({ length: +(process.argv[3] ?? 1) }, async () => { const pg = await cx.newPage()
  for (let x; (x = fila.shift());) { await pg.setViewportSize({ width: W[x[1]] ?? 1440, height: 900 }); await pg.goto(`http://127.0.0.1:${s.address().port}/${x[0]}/project/${x[1]}.dc.html`); await pg.waitForSelector('.tela'); await pg.evaluate(() => document.fonts.ready)
    const r = await pg.evaluate(() => { const out = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let n; (n = tw.nextNode());) { const e = n.parentElement; if (!e || ['SCRIPT', 'STYLE', 'TITLE', 'OPTION'].includes(e.tagName) || !e.offsetParent) continue
        for (const m of n.data.matchAll(/[^\s\u200b-]{2,}/g)) { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const tops = new Set([...g.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))); if (tops.size > 1) out.push(m[0]) } }
      return out })
    if (r.length) { ruins++; console.log(x.join(' '), [...new Set(r)].slice(0, 6).join(' | ')) } } }))
console.log(tot, 'pranchas,', ruins, 'com palavra partida'); await b.close(); s.close()
