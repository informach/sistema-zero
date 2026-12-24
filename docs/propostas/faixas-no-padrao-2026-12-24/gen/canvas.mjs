/** O canvas.json de cada faixa, a partir das páginas registradas com pg(). node gen/canvas.mjs [faixas] */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { FX, FAIXAS, RAIZ, valor } from './telas.mjs'
import { TELAS, PAGINAS, FALHAS } from './carrega.mjs'
if (FALHAS.length) throw Error(FALHAS.join('\n'))
const G = (t) => t.trim().split(/\s+/), by = Object.fromEntries(TELAS.map((t) => [t.arq, t]))
export const titulo = (f) => { const x = FAIXAS.find((q) => q.id === f); return `${x.nome} (${(x.idade ?? x.anos).replace(/(\d) (?:e|a) (\d)/, '$1–$2')}): tudo no mesmo padrão, proposta` }
const repetidas = [], usadas = new Set()
for (const p of PAGINAS) for (const [, l] of p.fileiras) for (const a of G(l)) { if (!by[a]) throw Error(`página ${p.id}: prancha ${a} não existe`); if (usadas.has(a)) repetidas.push(a); usadas.add(a) }
if (repetidas.length) throw Error('em duas fileiras: ' + repetidas)
const fora = TELAS.filter((t) => !usadas.has(t.arq)).map((t) => t.arq); if (fora.length) throw Error('fora das páginas: ' + fora)
for (const f of process.argv[2]?.split(',') ?? FX) {
  const ha = `${RAIZ}out/${f}/alturas.json`, H = existsSync(ha) ? JSON.parse(readFileSync(ha, 'utf8')) : {}, boards = {}, notes = {}, order = [], pages = [], sem = []
  for (const p of PAGINAS) {
    let y = 0, tem = false
    p.fileiras.forEach(([t, l], ri) => {
      const as = G(l).filter((a) => by[a].faixas.includes(f)); if (!as.length) return
      tem = true; let x = 0, maxB = 0; const W = as.reduce((s, a) => s + by[a].w + 80, -80)
      if (valor(t, f)) notes[`t-${p.id}-${ri}`] = { x: 0, y: y - 250, text: valor(t, f), kind: 'title1', maxW: Math.max(W, 1440), page: p.id }
      for (const a of as) {
        const b = by[a], h = H[a]; if (!h) { sem.push(a); continue }
        boards[a + '.dc.html'] = { x, y, w: b.w, h, title: valor(b.titulo, f), page: p.id }; order.push(a + '.dc.html')
        const nota = typeof b.nota === 'string' ? b.nota : valor(b.nota, f); let base = y + h
        if (nota) { const w = b.w < 500 ? 390 : b.w < 900 ? 620 : 760, fs = b.w < 500 ? 20 : 24, cpl = (w - 48) / (fs * .52), nh = nota.split('\n').reduce((s, q) => s + Math.max(1, Math.ceil(q.length / cpl)), 0) * fs * 1.45 + 60; notes['n-' + a] = { x, y: y + h + 40, w, text: nota, size: fs, fill: 'orange', page: p.id }; base += 40 + nh }
        maxB = Math.max(maxB, base); x += b.w + 80
      }
      y = Math.ceil(maxB) + 420
    })
    if (tem) pages.push({ id: p.id, name: p.nome })
  }
  if (sem.length) console.log(f, 'sem altura (rode gen/monta.mjs):', sem.join(' '))
  writeFileSync(`${RAIZ}out/${f}/project/canvas.json`, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: titulo(f), launch: { view: 'canvas', page: pages[0]?.id }, pages, boards, order, notes, designSystems: [] }))
  console.log(f, order.length, 'pranchas', Object.keys(notes).length, 'notas,', pages.length, 'páginas')
}
