/** Folha de conferência: várias fotos lado a lado. node gen/folha.mjs saida.jpg altura Tela Tela ... */
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import { RAIZ, REPO } from './base.mjs'
const [sai, h, ...l] = process.argv.slice(2), { chromium } = createRequire(REPO + 'packages/funnel/package.json')('playwright'), b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1900, height: 1000 } })
await pg.setContent(`<body style="margin:0;background:#888;display:flex;gap:14px;padding:14px;align-items:flex-start;width:max-content;font:700 18px sans-serif;color:#fff">${l.map((t) => `<div>${t}<br><img src="data:image/png;base64,${readFileSync(`${RAIZ}shots/${t}.png`).toString('base64')}" style="height:${h}px;display:block"></div>`).join('')}</body>`)
await (await pg.$('body')).screenshot({ path: sai, type: 'jpeg', quality: 86 }); await b.close()
