/** Monta as pranchas no motor do canvas, mede, aponta estouro e fotografa.
    node gen/monta.mjs [--f explorador,inventor] [--p id-da-pagina] [Prancha ou começo do nome ...] */
import { createRequire } from 'node:module'; import { writeFileSync, readFileSync, existsSync, mkdirSync, copyFileSync, rmSync } from 'node:fs'; import http from 'node:http'
import { doc, RAIZ, ARQ, FX, valor } from './telas.mjs'
import { TELAS, PAGINAS, FALHAS } from './carrega.mjs'
for (const x of FALHAS) console.log('ARQUIVO COM ERRO', x)
const arg = process.argv.slice(2), tira = (k) => { const i = arg.indexOf(k); return i < 0 ? '' : arg.splice(i, 2)[1] }
const fx = (tira('--f') || FX.join()).split(','), pag = tira('--p'), dentro = pag ? new Set(PAGINAS.filter((p) => p.id === pag).flatMap((p) => p.fileiras.flatMap((r) => r[1].trim().split(/\s+/)))) : null
const fila = fx.flatMap((f) => TELAS.filter((t) => t.faixas.includes(f) && (!dentro || dentro.has(t.arq)) && (!arg.length || arg.some((a) => t.arq.startsWith(a)))).map((t) => ({ f, t })))
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }
const H = {}
for (const f of fx) { mkdirSync(`${RAIZ}out/${f}/project`, { recursive: true }); mkdirSync(`${RAIZ}shots/${f}`, { recursive: true }); copyFileSync(RAIZ + '../faisca-uniformizacao-2026-12-24/project/support.js', `${RAIZ}out/${f}/project/support.js`); H[f] = {} }
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const a = u.startsWith('/_blob/') || u.includes('/_blob/') ? ARQ[u.split('/_blob/')[1]] : RAIZ + 'out' + u; if (!a || !existsSync(a)) { r.writeHead(404).end(); return } r.writeHead(200, { 'content-type': T[a.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }).end(readFileSync(a)) }).listen(0)
const base = `http://127.0.0.1:${s.address().port}/`
/* no máximo dois navegadores ao mesmo tempo na máquina: quem chega depois espera a vez */
const vagas = [0, 1].map((i) => `${RAIZ}out/.vaga${i}`); let vaga
const livre = (v) => { try { mkdirSync(v); writeFileSync(v + '/pid', String(process.pid)); return true } catch { try { process.kill(Number(readFileSync(v + '/pid', 'utf8')), 0) } catch (e) { if (e.code !== 'EPERM') rmSync(v, { recursive: true, force: true }) } return false } }
while (!(vaga = vagas.find(livre))) await new Promise((r) => setTimeout(r, 400))
process.on('exit', () => rmSync(vaga, { recursive: true, force: true }))
const { chromium } = createRequire(RAIZ + '../../../packages/funnel/package.json')('playwright')
const b = await chromium.launch(), cx = await b.newContext(), ruins = []
const conta = fila.length
await Promise.all(Array.from({ length: 4 }, async () => {
  const pg = await cx.newPage(), err = []
  pg.on('console', (m) => m.type() === 'error' && err.push(m.text())); pg.on('requestfailed', (r) => err.push('falhou ' + r.url().slice(-60)))
  for (let x; (x = fila.shift());) {
    const { f, t } = x; err.length = 0
    try {
      const html = t.html(f, t.w), arq = `${RAIZ}out/${f}/project/${t.arq}.dc.html`
      if (/undefined|NaN|\[object/.test(html.replace(/<svg[\s\S]*?<\/svg>/g, ''))) err.push('tem undefined/NaN')
      if (/—|Vivi/.test(html)) err.push('travessão ou Vivi')
      writeFileSync(arq, doc(f, t, html, 900)); await pg.setViewportSize({ width: t.w, height: 700 }); await pg.goto(`${base}${f}/project/${t.arq}.dc.html`)
      await pg.waitForSelector('.tela', { timeout: 15000 }); await pg.evaluate(() => document.fonts.ready); await pg.waitForLoadState('load')
      const r = await pg.evaluate(async () => { await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); const t = document.querySelector('.tela'), W = t.getBoundingClientRect(), ruim = []; for (const e of t.querySelectorAll('*')) { if (e.closest('[data-corta]') || (e.closest('svg') && e.tagName !== 'svg')) continue; const q = e.getBoundingClientRect(), tx = (e.textContent || '').trim().slice(0, 34); if (q.right > W.right + 1 || q.left < W.left - 1) ruim.push('passa: ' + e.tagName + ' ' + tx); if (['BUTTON', 'A', 'H1', 'H2', 'H3', 'P', 'SPAN', 'LI', 'B', 'TD'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline') ruim.push('estoura: ' + e.tagName + ' ' + tx); if (e.tagName === 'IMG' && !e.naturalWidth) ruim.push('img'); if (['BUTTON', 'A'].includes(e.tagName) && q.height && q.height < 38 && getComputedStyle(e).display !== 'inline') ruim.push('alvo baixo ' + Math.round(q.height) + ': ' + tx) } return { h: Math.ceil(W.height), ruim: [...new Set(ruim)].slice(0, 6), fonte: [...document.fonts].some((x) => x.status === 'loaded') } })
      H[f][t.arq] = r.h; writeFileSync(arq, doc(f, t, html, r.h)); await pg.setViewportSize({ width: t.w, height: Math.min(r.h, 6000) }); await pg.screenshot({ path: `${RAIZ}shots/${f}/${t.arq}.png` })
      const av = [r.fonte ? '' : 'SEM FONTE', ...r.ruim, ...err].filter(Boolean); if (av.length) ruins.push(`${f} ${t.arq} ${t.w}x${r.h}: ${av.join(' | ').slice(0, 420)}`)
    } catch (e) { ruins.push(`${f} ${t.arq}: ERRO ${e.message.slice(0, 300)}`) }
  }
}))
await b.close(); s.close()
for (const f of fx) { const a = `${RAIZ}out/${f}/alturas.json`; writeFileSync(a, JSON.stringify({ ...(existsSync(a) ? JSON.parse(readFileSync(a, 'utf8')) : {}), ...H[f] })) }
console.log(`${conta} pranchas, ${ruins.length} com aviso`); for (const r of ruins.sort()) console.log(r)
