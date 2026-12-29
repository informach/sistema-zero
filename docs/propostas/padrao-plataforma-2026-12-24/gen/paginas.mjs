/** Junta, para o design system, a foto de cada página nas sete faixas e a definição escrita dela.
    A definição vem dos modelo() das telas (../faixas-no-padrao-2026-12-24/gen/t*.mjs). Rode depois do monta.mjs: node gen/paginas.mjs */
import { writeFileSync, readFileSync, mkdirSync, existsSync } from 'node:fs'; import { execFileSync } from 'node:child_process'
import { TELAS, MODELOS, FALHAS } from '../../faixas-no-padrao-2026-12-24/gen/carrega.mjs'
import { FAIXAS } from './faixas.mjs'
/* node gen/paginas.mjs [Prancha...] : só as páginas conferidas entram no design system. A lista fica em gen/paginas-prontas.json; o argumento acrescenta.
   node gen/paginas.mjs --so Prancha... : refaz só essas e deixa as outras como estão (basta montar as pranchas delas). */
if (FALHAS.length) console.log('arquivo de tela que não abriu agora:', FALHAS.map((x) => x.slice(0, 160)).join('\n'))
const RAIZ = new URL('../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), PROP = RAIZ + '../', LARG = 720, MAX = 1080
const ORDEM = ['Chegar', 'Início', 'Aprender', 'Aula', 'Bibliotecas', 'Criar', 'Dentro das ferramentas', 'Meu espaço', 'Conviver', 'Avisos']
/* as telas dizem o grupo do menu; aqui os grupos grandes se dividem por assunto */
const ASSUNTO = { 'Início': /^Inicio/, Aula: /^(Aula|Quiz)/, Bibliotecas: /^(Mapa|Bib|Jogo|Simulado|Abre|Desafio(?=[A-Z])|Fim(?!Trilha))/ }
for (const m of MODELOS) for (const [g, r] of Object.entries(ASSUNTO)) if (m.grupo === 'Aprender' && r.test(m.arq)) m.grupo = g
const nome = Object.fromEntries(TELAS.map((t) => [t.arq, typeof t.titulo === 'function' ? t.titulo('explorador') : typeof t.titulo === 'object' ? Object.values(t.titulo)[0] : t.titulo]))
const grupos = [...new Set(MODELOS.map((m) => m.grupo))], fora = grupos.filter((g) => !ORDEM.includes(g)); if (fora.length) console.log('grupos sem lugar na ordem:', fora)
const pos = (g) => { const i = ORDEM.indexOf(g); return i < 0 ? 99 : i }
mkdirSync(RAIZ + 'paginas', { recursive: true })
const fPr = RAIZ + 'gen/paginas-prontas.json', PRONTAS = [...new Set([...(existsSync(fPr) ? JSON.parse(readFileSync(fPr, 'utf8')) : []), ...process.argv.slice(2).filter((x) => x !== '--so')])].sort()
const SO = process.argv.includes('--so') ? process.argv.slice(2).filter((x) => x !== '--so') : null
const semModelo = PRONTAS.filter((a) => !MODELOS.some((m) => m.arq === a)); if (semModelo.length) throw Error('página pronta que não abriu: ' + semModelo.join(' '))
writeFileSync(fPr, JSON.stringify(PRONTAS, null, 1) + '\n')
const pedidos = MODELOS.filter((m) => (SO ?? PRONTAS).includes(m.arq)).sort((a, b) => pos(a.grupo) - pos(b.grupo)).map((m) => {
  const t = TELAS.find((x) => x.arq === m.arq); if (!t) throw Error('modelo sem prancha: ' + m.arq)
  const fotos = FAIXAS.flatMap((f) => { const a = f.id === 'faisca' ? (m.faisca ? `${PROP}faisca-uniformizacao-2026-12-24/shots/${m.faisca}.png` : '') : t.faixas.includes(f.id) ? `${PROP}faixas-no-padrao-2026-12-24/shots/${f.id}/${m.arq}.png` : ''; if (a && !existsSync(a)) { console.log('sem foto:', m.arq, f.id); return [] } return a ? [[f.id, a]] : [] })
  /* o estado pode ser o id de uma prancha ou o nome escrito */ const falta = m.estados.filter((e) => !nome[e] && /^[A-Z][a-z]+[A-Z]\w*$/.test(e)); if (falta.length) console.log(m.arq, 'estados sem prancha:', falta.join(' '))
  return { ...m, estados: m.estados.filter((e) => !falta.includes(e)).map((e) => nome[e] ?? e), fotos, larg: LARG }
})
const saida = execFileSync('python', [RAIZ + 'gen/paginas.py', RAIZ + 'paginas', String(LARG), String(MAX), ...(SO ? ['--so'] : [])], { input: JSON.stringify(pedidos.map((p) => ({ arq: p.arq, fotos: p.fotos }))), maxBuffer: 1e8 })
const med = JSON.parse(saida), cel = 578, linha = (hs) => { let s = 0; for (let i = 0; i < hs.length; i += 2) s += Math.max(...hs.slice(i, i + 2)) + 12; return s }
/* a lista de Componentes sai na ordem do nome da pasta: o número é o do assunto, e as páginas ficam juntas depois das peças */
const out = pedidos.map((p) => ({ id: `Pagina${String(pos(p.grupo) + 1).padStart(2, '0')}_${p.arq}`, ordem_do_grupo: pos(p.grupo) + 1, ...p, fotos: med[p.arq], alt: Math.ceil(linha(FAIXAS.map((f) => (med[p.arq][f.id]?.h ?? 170) / LARG * cel + 40)) + 8) }))
const antes = SO ? JSON.parse(readFileSync(RAIZ + 'gen/paginas.json', 'utf8')) : null
writeFileSync(RAIZ + 'gen/paginas.json', JSON.stringify(antes ? antes.map((p) => out.find((x) => x.arq === p.arq) ?? p) : out, null, 1) + '\n'); console.log(out.length, 'páginas')
