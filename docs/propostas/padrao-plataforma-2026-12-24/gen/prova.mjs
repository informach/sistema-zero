/** Confere as peças no navegador: monta cada exemplo nas sete faixas, mede estouro e fotografa. node gen/prova.mjs [Peça...] */
import { createRequire } from 'node:module'; import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync } from 'node:fs'; import { pathToFileURL } from 'node:url'
import { escreve, SAIDA, ARQ } from './ds.mjs'
const RAIZ = new URL('../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
await escreve()
const { chromium } = createRequire(RAIZ + '../../../packages/funnel/package.json')('playwright')
const so = process.argv.slice(2), shots = RAIZ + 'shots/'; mkdirSync(shots, { recursive: true })
const css = readFileSync(SAIDA + 'components/bundle.css', 'utf8'), tok = readFileSync(RAIZ + 'gen/.tokens-de-prova.css', 'utf8')
const b = await chromium.launch(), cx = await b.newContext(), alt = {}
await cx.route('**/_blob/*', (r) => { const f = ARQ(r.request().url().split('/_blob/')[1]); return f ? r.fulfill({ body: readFileSync(f), contentType: f.endsWith('svg') ? 'image/svg+xml' : 'image/webp' }) : r.abort() })
await cx.route('http://ds.test/*', (r) => { const c = r.request().url().split('/').pop(); return c.includes('.') || !c ? r.abort() : r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><html data-theme="jovens"><head><style>${tok}</style><style>${css}</style></head><body>${readFileSync(SAIDA + 'components/' + c + '/preview.html', 'utf8')}</body></html>` }) })
const fila = readdirSync(SAIDA + 'components').filter((d) => existsSync(SAIDA + 'components/' + d + '/preview.html') && (!so.length || so.includes(d)))
/* quatro abas ao mesmo tempo; as letras ficam em cache no contexto */
await Promise.all(Array.from({ length: 4 }, async () => {
  const pg = await cx.newPage()
  for (let c; (c = fila.shift());) {
    await pg.setViewportSize({ width: c === 'Cover' ? 960 : 1180, height: 200 })
    await pg.goto('http://ds.test/' + c, { waitUntil: 'load' }); await pg.evaluate(() => document.fonts.ready)
    const r = await pg.evaluate(() => { const ruim = []; for (const e of document.querySelectorAll('.fx *')) { if (e.closest('svg') && e.tagName !== 'svg') continue; const q = e.getBoundingClientRect(), cel = e.closest('.cel')?.getBoundingClientRect(); if (cel && (q.right > cel.right + 1 || q.left < cel.left - 1) && !e.closest('i')) ruim.push('sai: ' + e.tagName + ' ' + (e.textContent || '').trim().slice(0, 26)); if (!e.hasAttribute('data-corta') && ['BUTTON', 'A', 'H3', 'P', 'SPAN', 'B'].includes(e.tagName) && e.scrollWidth > e.clientWidth + 2 && e.clientWidth && getComputedStyle(e).display !== 'inline') ruim.push('estoura: ' + e.tagName + ' ' + (e.textContent || '').trim().slice(0, 26)); if (e.tagName === 'IMG' && !e.naturalWidth) ruim.push('img') } return { h: Math.ceil(document.body.getBoundingClientRect().height), larg: document.documentElement.scrollWidth, ruim: [...new Set(ruim)].slice(0, 6), nunito: [...document.fonts].some((x) => x.family.includes('Nunito') && x.status === 'loaded') } })
    alt[c] = r.h; await pg.screenshot({ path: shots + c + '.png', fullPage: true }); console.log(c, r.larg + 'x' + r.h, r.nunito || c === 'Cover' ? '' : 'SEM LETRA', r.ruim.join(' | '))
  }
}))
await b.close()
const fa = RAIZ + 'gen/alturas.json'; delete alt.Cover
writeFileSync(fa, JSON.stringify({ ...(existsSync(fa) ? JSON.parse(readFileSync(fa, 'utf8')) : {}), ...alt }, null, 1) + '\n')
