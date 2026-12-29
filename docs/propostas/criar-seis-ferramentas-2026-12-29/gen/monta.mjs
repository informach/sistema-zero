/** Monta as telas, mede, aponta defeito e fotografa. node gen/monta.mjs [--f faisca,inventor] [--abas 2] [Tela ...]
    Com o motor do canvas por perto (support.js, que não vai para o repositório) usa ele; sem ele, a mesma página sem o motor. */
import { createRequire } from 'node:module'; import { writeFileSync, readFileSync, existsSync, mkdirSync, copyFileSync } from 'node:fs'; import http from 'node:http'; import { fileURLToPath } from 'node:url'
import { T, TELAS, TODAS, V } from './base.mjs'
import { carrega } from './carrega.mjs'
await carrega()
const AQUI = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/'), SUP = [process.env.DC_SUPPORT, ...['../', '../../../../../../docs/propostas/'].map((d) => `${AQUI}${d}faisca-uniformizacao-2026-12-24/project/support.js`)].find((f) => f && existsSync(f))
const a = process.argv.slice(2), tira = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1] }, fx = tira('--f', [...TODAS, 'familia', 'equipe'].join()).split(','), ABAS = +tira('--abas', 2)
const fila = fx.flatMap((f) => TELAS.filter((t) => t.faixas.includes(f) && (!a.length || a.some((x) => t.arq === x || (x.endsWith('*') && t.arq.startsWith(x.slice(0, -1)))))).map((t) => ({ f, t })))
const TP = { html: 'text/html; charset=utf-8', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }, H = {}
for (const f of fx) { mkdirSync(`${AQUI}out/${f}/project`, { recursive: true }); mkdirSync(`${AQUI}shots/${f}`, { recursive: true }); SUP ? copyFileSync(SUP, `${AQUI}out/${f}/project/support.js`) : 0; H[f] = {} }
const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), p = u.includes('/_blob/') ? T.ARQ[u.split('/_blob/')[1]] : AQUI + 'out' + u; if (!p || !existsSync(p)) { r.writeHead(404).end(); return } let c = readFileSync(p); if (!SUP && p.endsWith('.dc.html')) c = c.toString().replace(/<script[^>]*support\.js[^>]*><\/script>/, '').replace(/<\/?helmet>/g, ''); r.writeHead(200, { 'content-type': TP[p.split('.').pop()] || 'text/plain', 'cache-control': 'max-age=600' }).end(c) }).listen(0)
const base = `http://127.0.0.1:${s.address().port}/`, { chromium } = createRequire(AQUI + '../../../packages/funnel/package.json')('playwright')
const b = await chromium.launch(), cx = await b.newContext(), ruins = [], tot = fila.length
const banda = (f, t) => t.banda ?? f, tt = (f, t) => ({ ...t, titulo: typeof t.titulo === 'object' ? V(f, t.titulo) : t.titulo })
await Promise.all(Array.from({ length: ABAS }, async () => { const pg = await cx.newPage(), err = []
  pg.on('console', (m) => m.type() === 'error' && err.push(m.text())); pg.on('requestfailed', (r) => err.push('falhou ' + r.url().slice(-60)))
  for (let x; (x = fila.shift());) { const { f, t } = x; err.length = 0
    try { const html = t.html(f, t.w), arq = `${AQUI}out/${f}/project/${t.arq}.dc.html`, limpo = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<style[\s\S]*?<\/style>/g, ''), D = (h) => t.doc ? t.doc(tt(f, t), html, h) : T.doc(banda(f, t), tt(f, t), html, h)
      if (/undefined|NaN|\[object/.test(html)) err.push('tem undefined/NaN: ' + (html.match(/.{50}(undefined|NaN|\[object).{20}/s)?.[0] ?? ''))
      if (/—|Vivi|\bpais\b/i.test(limpo)) err.push('palavra proibida ' + limpo.match(/.{20}(—|Vivi|\bpais\b)/i)?.[0])
      writeFileSync(arq, D(900)); await pg.setViewportSize({ width: t.w, height: 700 }); await pg.goto(`${base}${f}/project/${t.arq}.dc.html`)
      await pg.waitForSelector('.tela', { timeout: 15000 }); await pg.evaluate(() => document.fonts.ready); await pg.waitForLoadState('load')
      const r = await pg.evaluate(async () => { await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); const t = document.querySelector('.tela'), W = t.getBoundingClientRect(), ruim = []
        for (const e of t.querySelectorAll('*')) { if (e.closest('svg') && e.tagName !== 'svg') continue; const c = e.parentElement?.closest('[data-corta]'), q = e.getBoundingClientRect(), tx = (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 34), vis = getComputedStyle(e)
          if (!q.width || vis.position === 'absolute' && (e.tagName === 'svg' || vis.clipPath !== 'none')) continue
          if (c && e.tagName !== 'svg' && !(e.tagName === 'IMG' && vis.position === 'absolute')) { const k = c.getBoundingClientRect(); if (q.right > k.right + 2 || q.left < k.left - 2 || q.bottom > k.bottom + 2) ruim.push(`cortado: ${e.tagName} ${tx}`) } else if (q.right > W.right + 1 || q.left < W.left - 1) ruim.push('passa: ' + e.tagName + ' ' + tx)
          if (['BUTTON', 'A', 'H1', 'H2', 'H3', 'P', 'SPAN', 'LI', 'B', 'TD', 'SECTION', 'DIV'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && vis.display !== 'inline' && !e.matches('[data-corta]')) ruim.push('estoura: ' + e.tagName + ' ' + tx)
          if (e.tagName === 'IMG' && !e.naturalWidth) ruim.push('img'); if (!['Mostrar menu','Mudar o nome'].includes(tx) && ['BUTTON', 'A', 'INPUT', 'SELECT'].includes(e.tagName) && vis.display !== 'inline' && !e.matches('.chave,[data-mini],.menu a') && (q.height < 43.5 || q.width < 43.5)) ruim.push(`alvo ${Math.round(q.width)}x${Math.round(q.height)}: ` + tx)
          if (e.children.length === 0 && tx && parseFloat(vis.fontSize) < 13.5 && !e.closest('[data-mini]')) ruim.push(`letra ${parseFloat(vis.fontSize).toFixed(1)}: ${tx}`)
          if (e.tagName === 'BUTTON' && vis.whiteSpace !== 'nowrap' && e.matches('.bt') && q.height > 1.7 * parseFloat(vis.minHeight || 99)) ruim.push('botao quebrou: ' + tx) }
        return { h: Math.ceil(W.height), ruim: [...new Set(ruim)].slice(0, 7), fonte: [...document.fonts].some((x) => x.status === 'loaded') } })
      H[f][t.arq] = r.h; writeFileSync(arq, D(r.h)); await pg.setViewportSize({ width: t.w, height: Math.min(r.h, 6000) }); await pg.screenshot({ path: `${AQUI}shots/${f}/${t.arq}.png` })
      if (t.cabe && r.h > t.cabe) err.push('alta')
      const av = [r.fonte ? '' : 'SEM FONTE', ...r.ruim, ...err].filter(Boolean); if (av.length) ruins.push(`${f} ${t.arq} ${t.w}x${r.h}: ${av.join(' | ').slice(0, 520)}`)
    } catch (e) { ruins.push(`${f} ${t.arq}: ERRO ${e.stack.split('\n').slice(0, 2).join(' ').slice(0, 260)}`) } } }))
await b.close(); s.close()
for (const f of fx) { const p = `${AQUI}out/${f}/alturas.json`; writeFileSync(p, JSON.stringify({ ...(existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : {}), ...H[f] })) }
console.log(`${tot} telas, ${ruins.length} com aviso`); for (const r of ruins.sort()) console.log(r)
