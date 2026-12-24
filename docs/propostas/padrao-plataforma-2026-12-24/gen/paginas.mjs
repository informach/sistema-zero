/** Junta, para o design system, a foto de cada página nas sete faixas e a definição escrita dela.
    A definição vem dos modelo() das telas (../faixas-no-padrao-2026-12-24/gen/t*.mjs). Rode depois do monta.mjs: node gen/paginas.mjs */
import { writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'
import { TELAS, MODELOS, FALHAS } from '../../faixas-no-padrao-2026-12-24/gen/carrega.mjs'
import { FAIXAS } from './faixas.mjs'
if (FALHAS.length) throw Error(FALHAS.join('\n'))
const RAIZ = new URL('../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), PROP = RAIZ + '../', LARG = 720, MAX = 1080
const ORDEM = ['Chegar', 'Aprender', 'Aula', 'Bibliotecas', 'Criar', 'Ferramentas', 'Meu espaço', 'Comunidade', 'Ajuda', 'Avisos']
const nome = Object.fromEntries(TELAS.map((t) => [t.arq, typeof t.titulo === 'function' ? t.titulo('explorador') : typeof t.titulo === 'object' ? Object.values(t.titulo)[0] : t.titulo]))
const grupos = [...new Set(MODELOS.map((m) => m.grupo))], fora = grupos.filter((g) => !ORDEM.includes(g)); if (fora.length) console.log('grupos sem lugar na ordem:', fora)
const pos = (g) => { const i = ORDEM.indexOf(g); return i < 0 ? 99 : i }
mkdirSync(RAIZ + 'paginas', { recursive: true })
const pedidos = [...MODELOS].sort((a, b) => pos(a.grupo) - pos(b.grupo)).map((m) => {
  const t = TELAS.find((x) => x.arq === m.arq); if (!t) throw Error('modelo sem prancha: ' + m.arq)
  const fotos = FAIXAS.flatMap((f) => { const a = f.id === 'faisca' ? (m.faisca ? `${PROP}faisca-uniformizacao-2026-12-24/shots/${m.faisca}.png` : '') : t.faixas.includes(f.id) ? `${PROP}faixas-no-padrao-2026-12-24/shots/${f.id}/${m.arq}.png` : ''; if (a && !existsSync(a)) { console.log('sem foto:', m.arq, f.id); return [] } return a ? [[f.id, a]] : [] })
  const falta = m.estados.filter((e) => !nome[e]); if (falta.length) console.log(m.arq, 'estados sem prancha:', falta.join(' '))
  return { ...m, estados: m.estados.filter((e) => nome[e]).map((e) => nome[e]), fotos, larg: LARG }
})
const saida = execFileSync('python', [RAIZ + 'gen/paginas.py', RAIZ + 'paginas', String(LARG), String(MAX)], { input: JSON.stringify(pedidos.map((p) => ({ arq: p.arq, fotos: p.fotos }))), maxBuffer: 1e8 })
const med = JSON.parse(saida), cel = 578, linha = (hs) => { let s = 0; for (let i = 0; i < hs.length; i += 2) s += Math.max(...hs.slice(i, i + 2)) + 12; return s }
const out = pedidos.map((p) => ({ id: 'Pagina' + p.arq, ...p, fotos: med[p.arq], alt: Math.ceil(linha(FAIXAS.map((f) => (med[p.arq][f.id]?.h ?? 170) / LARG * cel + 40)) + 8) }))
writeFileSync(RAIZ + 'gen/paginas.json', JSON.stringify(out, null, 1) + '\n'); console.log(out.length, 'páginas')
