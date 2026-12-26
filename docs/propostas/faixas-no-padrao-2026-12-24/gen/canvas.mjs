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
/* O Estúdio do Explorador inteiro numa página só, com o endereço da sugestão que a Helena aprovou (24/12/2026): é ali que ela confere como vai ficar.
   As pranchas saem das páginas 7, 7b e 9 desta faixa; o arquivo e o gerador de cada uma continuam os mesmos. */
const JUNTO = { explorador: { id: 'sugestao', nome: '7c. Estúdio do Explorador, como vai ficar', depois: 'aula', fileiras: [
  ['O Estúdio aberto em Criar', 'EdEstudio EdEstudioBlocos EdEstudioMudou EdEstudioJogando'],
  ['Dentro da aula, com o vídeo do lado', 'AulaEstudio ProjetoFalta ProjetoIsso'],
  ['Na aula, depois de tocar em Expandir: é a tela dos vídeos', 'GravaMesa GravaBlocos GravaRodando'],
  ['Verificar projeto, em tela cheia', 'GravaFalta GravaVerificou'],
  ['Enviar meu projeto, e Compartilhar na última aula do curso', 'AulaEnviar AulaEnviou'],
  ['As gavetas e os menus dos blocos', 'GravaGavetas GravaMenus'],
  ['Pôr personagens e cenários no jogo', 'EdPor EdTrazer EdTrazerCenario EdTrazerVazio'],
  ['Missão, versões e Mais opções', 'EdEstudioMissao EdEstudioVersoes EdEstudioMais'],
  ['Quando algo não vai bem', 'EdNaoGuardou EdTravou'],
  ['No tablet e no celular', 'EstudioT EdEstudioEstreito EdEstudioEstreitoJogo EdEstudioC'],
] } }
const paginasDe = (f) => {
  const j = JUNTO[f]; if (!j) return PAGINAS
  const la = new Set(j.fileiras.flatMap(([, l]) => G(l))), r = PAGINAS.map((p) => ({ ...p, fileiras: p.fileiras.map(([t, l]) => [t, G(l).filter((a) => !la.has(a)).join(' ')]).filter(([, l]) => l) }))
  r.splice(r.findIndex((p) => p.id === j.depois) + 1, 0, j); return r
}
/* Tablet e celular da mesma página dividem um quadro só (XxxT e XxxC viram XxxTC): o canvas aceita até 512 arquivos. As pranchas continuam separadas nos geradores e nas fotos. */
const VAO = 60, par = (f, a) => a.endsWith('T') && by[a.slice(0, -1) + 'C']?.faixas.includes(f) ? a.slice(0, -1) + 'C' : null
const junta = (f, a, c, H) => {
  const pj = `${RAIZ}out/${f}/project/`, le = (x) => readFileSync(`${pj}${x}.dc.html`, 'utf8'), corpo = (h) => h.slice(h.indexOf('</helmet>') + 9, h.lastIndexOf('</x-dc>'))
  const w = by[a].w + VAO + by[c].w, h = Math.max(H[a], H[c]), t = le(a), i = t.indexOf('</helmet>') + 9, j = t.lastIndexOf('</x-dc>'), nome = a + 'C', nt = [a, c].map((x) => typeof by[x].nota === 'string' ? by[x].nota : valor(by[x].nota, f)).filter(Boolean)
  const titulo = valor(by[a].titulo, f).replace(/ no tablet.*$/, '') + ' no tablet e no celular'
  writeFileSync(`${pj}${nome}.dc.html`, (t.slice(0, i) + `\n<div style="display:flex;align-items:flex-start;gap:${VAO}px;width:${w}px">${corpo(t)}${corpo(le(c))}</div>\n` + t.slice(j)).replace(/"\$preview":\{"width":\d+,"height":\d+\}/, `"$preview":{"width":${w},"height":${h}}`).replace(/<title>[^<]*/, `<title>${titulo}`))
  by[nome] = { arq: nome, w, faixas: FX, titulo, nota: [...new Set(nt)].join('\n') }; H[nome] = h; return nome
}
for (const f of process.argv[2]?.split(',') ?? FX) {
  const ha = `${RAIZ}out/${f}/alturas.json`, H = existsSync(ha) ? JSON.parse(readFileSync(ha, 'utf8')) : {}, boards = {}, notes = {}, order = [], pages = [], sem = []
  for (const p of paginasDe(f)) {
    let y = 0, tem = false; const pg = new Set(p.fileiras.flatMap(([, l]) => G(l)).filter((a) => by[a].faixas.includes(f) && H[a]))
    p.fileiras.forEach(([t, l], ri) => {
      const la = G(l).filter((a) => by[a].faixas.includes(f)), as = la.flatMap((a) => { const c = par(f, a); if (c && pg.has(a) && pg.has(c)) return [junta(f, a, c, H)]; return a.endsWith('C') && pg.has(a) && pg.has(a.slice(0, -1) + 'T') ? [] : [a] }); if (!as.length) return
      tem = true; let x = 0, maxB = 0; const W = as.reduce((s, a) => s + by[a].w + 80, -80)
      if (valor(t, f)) notes[`t-${p.id}-${ri}`] = { x: 0, y: y - 250, text: valor(t, f) + (as.some((a) => a.endsWith('TC')) && /tablet/i.test(valor(t, f)) && !/celular/i.test(valor(t, f)) ? (/^no /i.test(valor(t, f)) || / no tablet/.test(valor(t, f)) ? ' e no celular' : ' e celular') : ''), kind: 'title1', maxW: Math.max(W, 1440), page: p.id }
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
  writeFileSync(`${RAIZ}out/${f}/project/canvas.json`, JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: titulo(f), launch: { view: 'canvas', page: JUNTO[f]?.id ?? pages[0]?.id }, pages, boards, order, notes, designSystems: [] }))
  console.log(f, order.length, 'pranchas', Object.keys(notes).length, 'notas,', pages.length, 'páginas')
}
