/** As telas das três ferramentas que aparecem nos vídeos das aulas 3, 5 e 10, no celular, tiradas destas mesmas telas do canvas.
    node gen/telas-dos-videos.mjs   grava em recursos/transformando-o-vilao-em-aliado/telas/cel-*.webp
    Cada uma é um pedaço de 390 x 660 da tela, a partir de um título ou de um ponto. */
import { createRequire } from 'node:module'; import { REPO, TELAS, ARQ, doc, RAIZ } from './base.mjs'; import { carrega } from './carrega.mjs'
import { readFileSync } from 'node:fs'
await carrega()
const { curso, festa, cJ } = await import('./t4-em-casa.mjs'), { semanaP, SEMANA, hoje } = await import('./t11-plano.mjs'), { pronta } = await import('./t12-dizer.mjs')
const { montaJogo } = await import('./criar-jogo.mjs')
const T = Object.fromEntries(TELAS.map((t) => [t.arq, t.html])), ALT = 660
const troca = SEMANA.map((x, i) => i ? x : { ...x, u: 'Assistir' }), sabado = { ...SEMANA[3], k: 1, q: 'depois' }
const JOGO = () => cJ(390, montaJogo(390, { a: 'animais', h: 'mudar', nv: 1, marcou: ['mudar'] }))
/* nome: [tela, de onde começa: texto de um título ou px, quanto sobe (px)] */
const V = {
  'liberou-dizer': [() => festa(390, 'dizer', 3), 90], 'curso-dizer': [() => curso(390, 3), 'Use a tela a favor'],
  'dizer-lista': [() => T.DizerC(390), 0], 'dizer-frase': [() => pronta('travou', 1)(390), 0],
  'liberou-jogo': [() => festa(390, 'jogo', 5), 90], 'curso-jogo': [() => curso(390, 5), 'Criar um jogo'],
  'jogo-assunto': [() => JOGO(), '1. Com que'], 'jogo-exercitar': [() => JOGO(), '2. O que'], 'jogo-hoje': [() => JOGO(), '3. Como', 372],
  'liberou-plano': [() => festa(390, 'plano', 10), 90], 'curso-plano': [() => curso(390, 10), 'Plano Telas'],
  'plano-sabe': [() => T.PlanoDiasC(390), 'O plano já conhece'], 'plano-dias': [() => T.PlanoDiasC(390), 'Em quais dias'],
  'plano-semana': [() => semanaP(SEMANA)(390), 'A semana do', -125], 'plano-troca': [() => semanaP(troca)(390), 'A semana do', -125],
  'plano-hoje': [() => hoje(SEMANA[3])(390), 0], 'plano-mudou': [() => hoje(sabado)(390), 0], 'plano-foi': [() => hoje(sabado)(390), 'Já tentou', 230],
}
const so = process.argv.slice(2), { chromium } = createRequire(REPO + 'packages/funnel/package.json')('playwright'), sharp = createRequire(REPO + 'packages/admin/package.json')('sharp')
const b = await chromium.launch(), pg = await (await b.newContext({ deviceScaleFactor: 2, viewport: { width: 390, height: 900 } })).newPage(), TP = { svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png' }
let pagina = ''
await pg.route('http://tela.test/**', (r) => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: pagina }); const f = ARQ[decodeURIComponent(u.replace('/_blob/', ''))]; return f ? r.fulfill({ contentType: TP[f.split('.').pop()], body: readFileSync(f) }) : r.fulfill({ status: 404 }) })
for (const [nome, [html, de, sobe = 14]] of Object.entries(V)) { if (so.length && !so.includes(nome)) continue
  pagina = doc({ titulo: nome, w: 390 }, html(), 900).replace(/<script[^>]*support\.js[^>]*><\/script>/, '').replace(/<\/?helmet>/g, '')
  await pg.goto('http://tela.test/'); await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))) })
  const r = await pg.evaluate(([de, sobe]) => { const t = document.querySelector('.tela'), y0 = t.getBoundingClientRect().top + scrollY; let y = typeof de === 'number' ? de : null
    if (y === null) { const h = [...t.querySelectorAll('h2,h3,h4')].find((e) => e.textContent.trim().startsWith(de)); if (!h) return null; y = h.getBoundingClientRect().top + scrollY - y0 - sobe }
    return { y: y0 + y, h: y0 + t.offsetHeight } }, [de, sobe])
  if (!r) { console.log(nome, 'SEM O TÍTULO', de); continue }
  const y = Math.max(0, Math.min(r.y, r.h - ALT)), png = await pg.screenshot({ fullPage: true, clip: { x: 0, y, width: 390, height: ALT } })
  await sharp(png).webp({ quality: 88 }).toFile(`${REPO}docs/aulas-interativas-tecnico/recursos/transformando-o-vilao-em-aliado/telas/cel-${nome}.webp`); console.log(nome, Math.round(y), r.h)
}
await b.close()
