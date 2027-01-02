/** Monta as telas, mede, aponta defeito e fotografa. node gen/monta.mjs [Tela ...] [--abas 2] [--larguras 320,360,768]
    Com --larguras, as mesmas telas são conferidas em outros aparelhos, e as fotos vão para shots/larguras.
    Com o motor do canvas por perto (support.js, que não vai para o repositório) usa ele; sem ele, a mesma página sem o motor. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import { createRequire } from 'node:module'
import { ARQ, doc, RAIZ, REPO, TELAS } from './base.mjs'
import { carrega } from './carrega.mjs'

await carrega()
const SUP = [
  process.env.DC_SUPPORT,
  ...['docs/propostas/', '.claude/worktrees/fin-faisca-3/docs/propostas/'].map(
    (d) => `${REPO}${d}faisca-uniformizacao-2026-12-24/project/support.js`,
  ),
].find((f) => f && existsSync(f))
const a = process.argv.slice(2),
  i = a.indexOf('--abas'),
  ABAS = i < 0 ? 2 : +a.splice(i, 2)[1],
  j = a.indexOf('--larguras'),
  LARG = j < 0 ? null : a.splice(j, 2)[1].split(',').map(Number)
const fila = TELAS.filter(
    (t) =>
      !a.length ||
      a.some((x) => t.arq === x || (x.endsWith('*') && t.arq.startsWith(x.slice(0, -1)))),
  ).flatMap((t) => (LARG ? LARG.map((w) => ({ ...t, w, arq: `${t.arq}-${w}`, nome: t.arq })) : t)),
  tot = fila.length
const O = RAIZ + 'out/project/'
mkdirSync(O, { recursive: true })
mkdirSync(RAIZ + 'shots/larguras', { recursive: true })
if (SUP) copyFileSync(SUP, O + 'support.js')
const TP = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  png: 'image/png',
}
const arquivos = new Map(fila.map(({ arq }) => [`/${arq}.dc.html`, `${O}${arq}.dc.html`]))
for (const [nome, caminho] of Object.entries(ARQ)) arquivos.set('/_blob/' + nome, caminho)
if (SUP) arquivos.set('/support.js', O + 'support.js')
const s = http.createServer((q, r) => {
  let rota
  try {
    rota = decodeURIComponent(q.url.split('?')[0])
  } catch {
    return r.writeHead(400).end()
  }
  if (rota === '/favicon.ico') return r.writeHead(204).end()
  const p = arquivos.get(rota)
  if (!p || !existsSync(p)) return r.writeHead(404).end()
  let c = readFileSync(p)
  if (!SUP && p.endsWith('.dc.html'))
    c = c
      .toString()
      .replace(/<script[^>]*support\.js[^>]*><\/script>/, '')
      .replace(/<\/?helmet>/g, '')
  r.writeHead(200, {
    'content-type': TP[p.split('.').pop()] || 'text/plain',
    'cache-control': 'max-age=600',
  }).end(c)
})
await new Promise((resolve, reject) => {
  s.once('error', reject)
  s.listen(0, '127.0.0.1', resolve)
})
const { chromium } = createRequire(REPO + 'packages/funnel/package.json')('playwright'),
  b = await chromium.launch({ executablePath: process.env.CHROME_PATH }),
  cx = await b.newContext(),
  H = existsSync(RAIZ + 'out/alturas.json')
    ? JSON.parse(readFileSync(RAIZ + 'out/alturas.json', 'utf8'))
    : {},
  ruins = []
await Promise.all(
  Array.from({ length: ABAS }, async () => {
    const pg = await cx.newPage(),
      err = []
    pg.on('console', (m) => m.type() === 'error' && err.push(m.text()))
    pg.on('requestfailed', (r) => err.push('falhou ' + r.url().slice(-60)))
    while (fila.length) {
      const t = fila.shift()
      err.length = 0
      try {
        const html = t.html(t.w),
          arq = `${O}${t.arq}.dc.html`,
          limpo = html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
        if (/undefined|NaN|\[object/.test(html))
          err.push(
            'tem undefined/NaN: ' + (html.match(/.{50}(undefined|NaN|\[object).{20}/s)?.[0] ?? ''),
          )
        if (/—|–|\bpais\b/i.test(limpo))
          err.push('palavra proibida ' + limpo.match(/.{20}(—|–|\bpais\b)/i)?.[0])
        writeFileSync(arq, doc(t, html, 900))
        await pg.setViewportSize({ width: t.w, height: 700 })
        await pg.goto(`http://127.0.0.1:${s.address().port}/${t.arq}.dc.html`)
        await pg.waitForSelector('.tela', { timeout: 15000 })
        await pg.evaluate(() => document.fonts.ready)
        await pg.waitForLoadState('load')
        const r = await pg.evaluate(async () => {
          await Promise.all([...document.images].map((i) => i.decode().catch(() => 0)))
          const t = document.querySelector('.tela'),
            W = t.getBoundingClientRect(),
            ruim = []
          for (const e of t.querySelectorAll('*')) {
            if (e.closest('svg') && e.tagName !== 'svg') continue
            const c = e.parentElement?.closest('[data-corta]'),
              q = e.getBoundingClientRect(),
              tx = (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 34),
              vis = getComputedStyle(e)
            if (!q.width || vis.clipPath !== 'none') continue
            if (!c && (q.right > W.right + 1 || q.left < W.left - 1))
              ruim.push('passa: ' + e.tagName + ' ' + tx)
            if (
              [
                'BUTTON',
                'A',
                'H1',
                'H2',
                'H3',
                'H4',
                'P',
                'SPAN',
                'LI',
                'B',
                'TD',
                'SECTION',
                'DIV',
                'HEADER',
                'NAV',
              ].includes(e.tagName) &&
              e.scrollWidth > e.clientWidth + 2 &&
              e.clientWidth > 0 &&
              vis.display !== 'inline' &&
              !e.matches('[data-corta]') &&
              !c
            )
              ruim.push('estoura: ' + e.tagName + ' ' + tx)
            if (
              e.matches('textarea,input') &&
              (e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 3)
            )
              ruim.push('texto cortado no campo: ' + e.value.slice(0, 30))
            if (e.tagName === 'IMG' && !e.naturalWidth) ruim.push('img')
            if (
              ['BUTTON', 'A', 'INPUT', 'SELECT'].includes(e.tagName) &&
              vis.display !== 'inline' &&
              !e.closest('.adm') &&
              (q.height < 43.5 || q.width < 43.5)
            )
              ruim.push(`alvo ${Math.round(q.width)}x${Math.round(q.height)}: ` + tx)
            if (
              e.children.length === 0 &&
              tx &&
              e.tagName !== 'svg' &&
              parseFloat(vis.fontSize) < (e.closest('.adm') ? 11 : 13.5) &&
              !e.closest('[data-mini]')
            )
              ruim.push(`letra ${parseFloat(vis.fontSize).toFixed(1)}: ${tx}`)
            if (e.tagName === 'BUTTON' && e.matches('.btn') && e.scrollWidth > e.clientWidth + 1)
              ruim.push('botão apertado: ' + tx)
          }
          const bt = [...t.querySelectorAll('button')]
            .filter((e) => !e.closest('svg,[data-corta]'))
            .map((e) => [e, e.getBoundingClientRect()])
            .filter(([, q]) => q.width)
          bt.forEach(([a, p], i) => {
            for (const [b, q] of bt.slice(i + 1)) {
              if (
                !a.contains(b) &&
                Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 &&
                Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1 &&
                getComputedStyle(a).position !== 'absolute' &&
                getComputedStyle(b).position !== 'absolute'
              )
                ruim.push(
                  `um botão em cima do outro: ${(a.textContent || a.getAttribute('aria-label') || '').trim().slice(0, 20)} e ${(b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 20)}`,
                )
            }
          })
          if (W.width < 500) {
            for (const e of t.querySelectorAll('button')) {
              const q = e.getBoundingClientRect()
              if (q.width && Math.min(q.width, q.height) < 43.5)
                ruim.push(
                  `pequeno pro dedo ${Math.round(q.width)}x${Math.round(q.height)}: ${(e.textContent || e.getAttribute('aria-label') || '').slice(0, 24)}`,
                )
            }
            for (const e of t.querySelectorAll('[data-primeira]')) {
              const y = Math.round(e.getBoundingClientRect().bottom - W.top)
              if (W.width >= 360 && y > 560) ruim.push('só aparece depois de rolar: ' + y)
            }
          }
          const tw = document.createTreeWalker(t, NodeFilter.SHOW_TEXT)
          for (let n = tw.nextNode(); n; n = tw.nextNode()) {
            const e = n.parentElement
            if (
              !e ||
              !e.getClientRects().length ||
              e.closest('svg') ||
              getComputedStyle(e).clipPath !== 'none'
            )
              continue
            for (const m of n.data.matchAll(/[^\s-]{2,}/g)) {
              const g = document.createRange()
              g.setStart(n, m.index)
              g.setEnd(n, m.index + m[0].length)
              if (
                new Set(
                  [...g.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top)),
                ).size > 1
              )
                ruim.push('palavra partida: ' + m[0])
            }
          }
          return {
            h: Math.ceil(W.height),
            ruim: [...new Set(ruim)].slice(0, 8),
            fonte: [...document.fonts].some((x) => x.status === 'loaded'),
          }
        })
        if (!LARG) H[t.arq] = r.h
        writeFileSync(arq, doc(t, html, r.h))
        await pg.setViewportSize({ width: t.w, height: Math.min(r.h, 6000) })
        await pg.screenshot({ path: `${RAIZ}shots/${LARG ? 'larguras/' : ''}${t.arq}.png` })
        const av = [r.fonte ? '' : 'SEM FONTE', ...r.ruim, ...err].filter(Boolean)
        if (av.length) ruins.push(`${t.arq} ${t.w}x${r.h}: ${av.join(' | ').slice(0, 620)}`)
      } catch (e) {
        ruins.push(`${t.arq}: ERRO ${e.stack.split('\n').slice(0, 3).join(' ').slice(0, 300)}`)
      }
    }
  }),
)
await b.close()
s.close()
writeFileSync(RAIZ + 'out/alturas.json', JSON.stringify(H))
console.log(`${tot} telas, ${ruins.length} com aviso${SUP ? '' : ' (sem o motor do canvas)'}`)
for (const r of ruins.sort()) console.log(r)
