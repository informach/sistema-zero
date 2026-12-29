/** Junta as sete faixas e o quadro da equipe num canvas só. node gen/canvas.mjs → out/canvas/project */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'; import { fileURLToPath } from 'node:url'
import { TELAS, TODAS, V, T } from './base.mjs'
import { carrega } from './carrega.mjs'
await carrega()
const RZ = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/'), by = Object.fromEntries(TELAS.map((t) => [t.arq, t])), G = (t) => t.split(' ')
const FILAS = [['Chegar pelo mapa ou pela mesa do computador', 'DigMapa OfiMapa PcMesa DigMapaC OfiMapaC PcMesaC'], ['Digitação na biblioteca', 'DigJogo DigMeio DigQuase DigDica DigCerto DigFinal DigFim DigT DigC'], ['Digitação na aula', 'DigAula DigAulaQuase DigAulaCerto DigAulaCheia DigAulaT DigAulaC'], ['Digitação no Meu Computador', 'DigPcTreino DigPcCerto DigPcMissoes DigPcEvolucao DigPcC'], ['Oficina de Ideias na biblioteca', 'OfiJogo OfiMeio OfiQuase OfiDica OfiCerto OfiR2 OfiR3 OfiFim OfiT OfiC'], ['Oficina de Ideias na aula', 'OfiAula OfiAulaQuase OfiAulaCerto OfiAulaCheia OfiAulaT OfiAulaC'], ['Dois blocos na mesma parte da aula', 'AulaDois AulaDoisC'], ['Oficina de Ideias no Meu Computador', 'OfiPc OfiPcCerto OfiPcC']]
/* o que muda em cada faixa: o que o Guia diz, por que a tela é assim e o que melhora */
const GUIA = {
  faisca: 'O que o Guia diz: não pedir “digitação e ortografia como condição para demonstrar uma ideia”.\nPor que a tela é assim: só cinco teclas grandes, tocadas na própria tela, e um pedido feito de figuras e voz.\nO que melhora: a criança brinca sozinha, sem ler e sem um teclado de verdade.',
  explorador: 'O que o Guia diz: “manter a posição dos comandos e evitar muitos painéis abertos”, sem “exigir rapidez de digitação”.\nPor que a tela é assim: só as fileiras de letras, uma cor para cada mão, e nenhum relógio.\nO que melhora: ela sabe onde olhar e pode ir no tempo dela.',
  construtor: 'O que o Guia diz: “relacionar quantidade e preço” e não confundir jogar com dominar o teclado.\nPor que a tela é assim: uma cor por dedo no teclado e a conta da barraca ao lado do desenho.\nO que melhora: ela vê a conta mudar quando muda o preço ou os copos.',
  inventor: 'O que o Guia diz: não presumir “digitação rápida” nem “planejamento extenso” antes de um protótipo.\nPor que a tela é assim: os sinais mostram as duas teclas que se apertam juntas, e o protótipo muda no desenho a cada peça.\nO que melhora: dá para testar uma ideia, ver o que faltou e trocar só uma peça.',
  arquiteto: 'O que o Guia diz: “organização progressiva do espaço de trabalho” e “instruções segmentadas”.\nPor que a tela é assim: sem cenário, com a folha e o teclado neutro. Na Oficina, os dias da encomenda viram uma linha do tempo.\nO que melhora: o prazo e o lucro aparecem juntos, sem precisar guardar de cabeça.',
  visionario: 'O que o Guia diz: a pessoa define um público, registra decisões e explica os limites delas.\nPor que a tela é assim: a procura em cada preço vira um gráfico, e o resultado fica ao lado.\nO que melhora: ela compara preços com o que está na tela e justifica a escolha.',
  realizador: 'O que o Guia diz: não impor “velocidade de digitação como condição de entrada” nem supor interesse em empreender.\nPor que a tela é assim: textos do dia a dia de trabalho e uma proposta de serviço com cara de documento.\nO que melhora: treina o que serve para qualquer trabalho. O ritmo só informa: não vale estrela nem trava nada.',
}
const NM = { faisca: '1. Faísca', explorador: '2. Explorador', construtor: '3. Construtor', inventor: '4. Inventor', arquiteto: '5. Arquiteto', visionario: '6. Visionário', realizador: '7. Realizador' }
const PJ = `${RZ}out/canvas/project/`; rmSync(`${RZ}out/canvas`, { recursive: true, force: true }); mkdirSync(PJ, { recursive: true }); copyFileSync(`${RZ}out/faisca/project/support.js`, PJ + 'support.js')
const BL = existsSync(`${RZ}gen/blobs.json`) ? JSON.parse(readFileSync(`${RZ}gen/blobs.json`, 'utf8')) : {}, usa = new Set(), boards = {}, notes = {}, order = [], pages = [], fora = []
const pagina = (id, nome, f, filas, topo) => {
  const H = JSON.parse(readFileSync(`${RZ}out/${f}/alturas.json`, 'utf8')), vistas = new Set(); let y = 0; pages.push({ id, name: nome })
  if (topo) notes[`g-${id}`] = { x: 0, y: -900, w: 1440, text: topo, size: 28, fill: 'orange', page: id }
  filas.forEach(([t, l], i) => { const as = G(l).filter((a) => { if (!by[a]) throw Error('sem tela ' + a); return by[a].faixas.includes(f) }); if (!as.length) return; let x = 0, mx = 0
    if (t) notes[`t-${id}-${i}`] = { x: 0, y: y - 250, text: t, kind: 'title1', maxW: Math.max(1440, as.reduce((s, a) => s + by[a].w + 80, -80)), page: id }
    for (const a of as) { vistas.add(a); const b = by[a], h = H[a], nome = `${f}-${a}.dc.html`; if (!h) { fora.push(f + ' ' + a + ' sem altura'); continue }
      let s = readFileSync(`${RZ}out/${f}/project/${a}.dc.html`, 'utf8'); s = s.replace(/\/_blob\/([\w.-]+)/g, (m, n) => { usa.add(n); return BL[n] ? `/_blob/${BL[n]}` : m }); writeFileSync(PJ + nome, s)
      boards[nome] = { x, y, w: b.w, h, title: typeof b.titulo === 'object' ? V(f, b.titulo) : b.titulo, page: id }; order.push(nome); let base = y + h
      const nota = typeof b.nota === 'string' ? b.nota : b.nota ? V(f, b.nota) : ''; if (nota) { const w = b.w < 500 ? 390 : b.w < 900 ? 620 : 760, fs = b.w < 500 ? 20 : 24, nh = Math.ceil(nota.length / ((w - 48) / (fs * .52))) * fs * 1.45 + 60; notes[`n-${f}-${a}`] = { x, y: y + h + 40, w, text: nota, size: fs, fill: 'orange', page: id }; base += 40 + nh }
      mx = Math.max(mx, base); x += b.w + 80 }
    y = Math.ceil(mx) + 420 })
  for (const t of TELAS) if (t.faixas.includes(f) && !vistas.has(t.arq) && !(f === 'equipe')) fora.push(`${f} ${t.arq} fora das fileiras`)
}
pagina('mapa', '0. O que tem aqui', 'equipe', [['', 'Mapa']])
for (const f of TODAS) pagina(f, NM[f], f, FILAS, GUIA[f])
writeFileSync(PJ + 'canvas.json', JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'Digitação e Oficina de Ideias nas sete faixas, proposta', launch: { view: 'canvas', page: 'mapa' }, pages, boards, order, notes, designSystems: [] }))
const sem = [...usa].filter((n) => !BL[n]); writeFileSync(`${RZ}out/canvas/sem-id.json`, JSON.stringify(sem.map((n) => ({ nome: n, arq: T.ARQ[n] })), null, 1))
console.log(order.length, 'pranchas,', Object.keys(notes).length, 'notas,', pages.length, 'páginas;', usa.size, 'artes,', sem.length, 'sem id'); if (fora.length) console.log(fora.join('\n'))
