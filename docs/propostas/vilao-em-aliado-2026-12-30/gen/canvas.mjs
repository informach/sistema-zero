/** Junta as telas num canvas só. node gen/canvas.mjs → out/canvas/project (e out/canvas/sem-id.json com as artes por enviar) */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'
import { TELAS, ARQ, RAIZ } from './base.mjs'; import { carrega } from './carrega.mjs'
await carrega()
const by = Object.fromEntries(TELAS.map((t) => [t.arq, t])), H = JSON.parse(readFileSync(RAIZ + 'out/alturas.json', 'utf8'))
const PAG = [
  ['mapa', '0. O que tem aqui', '', [['', 'Mapa']]],
  ['medida', '1. O que a gente mede', 'As quatro perguntas seguem a promessa: enxergar a tela como ferramenta, aproveitar o interesse do filho, reconhecer a habilidade e usar isso em casa. São as mesmas no começo e no fim.\nA quarta fala dos últimos sete dias. Por isso a resposta do fim chega sete dias depois, com o plano já em uso.', [['O que o curso promete e o que a gente mede', 'GuiaMedida'], ['No começo da aula 1', 'Antes AntesC'], ['No fim da aula 10', 'Depois Mudou MudouC']]],
  ['aulas13', '2. Aulas 1 a 3', 'O cadastro do filho é o primeiro passo do mapa: primeiro nome, menino ou menina e idade. O nome aparece depois em todas as atividades.\nToda atividade fecha com o mesmo quadro: o que a tela permitiu, o que ele exercitou e onde isso ajuda.', [['Aula 1 · quem é o filho', 'Quem QuemC QuemKids Troca'], ['Aula 1 · Mapa de interesses do meu filho', 'Assuntos Mapa1 MapaC'], ['Aula 2 · O que entrou em ação?', 'A2Cena A2Fim A2Precisa A2C'], ['Aula 3 · Três jeitos de ajudar', 'A3Momento A3Fim A3C']]],
  ['aulas47', '3. Aulas 4 a 7', 'Assistir, jogar, conversar e pesquisar. Em cada uso, a pessoa vê o que só a tela permitiu: voltar a cena, tentar de novo, falar com quem tá longe, comparar respostas.', [['Aula 4 · Assiste comigo?', 'A4Video A4Fim A4C'], ['Aula 5 · Uma rodada do seu lado', 'A5Rodadas A5Olhar A5C'], ['Aula 5 · a aula apresenta a ferramenta “Criar um jogo”', 'Jogo JogoC JogoDepois'], ['Aula 5 · um jogo pra falar de um sentimento', 'JogoNina JogoNinaC JogoNinaDepois'], ['Aula 6 · Quem tá do outro lado?', 'A6Chamada A6Fim A6C'], ['Aula 7 · Dá pra concluir isso?', 'A7Fontes A7Fim A7C']]],
  ['aulas810', '4. Aulas 8 a 10', 'O quinto uso é criar. A pessoa faz um convite aberto, cria um jogo e termina com o plano de como usar a tela a favor do filho.', [['Aula 8 · Ateliê de ideias', 'A8Convites A8Meu A8C'], ['Aula 9 · O esconderijo do filhote', 'A9Testar A9JogarC A9Fim A9C'], ['Aula 10 · Plano Telas Aliadas', 'A10Plano A10Pronto A10C']]],
  ['casa', '5. As ferramentas', 'São quatro, e cada uma aproveita um momento em que a tela já aparece em casa. Ficam na página do curso, acima das aulas.\nA aula 5 apresenta “Criar um jogo”, e por isso ele também aparece na página das aulas 4 a 7. É a mesma ferramenta.', [['Onde elas ficam', 'Curso CursoC'], ['Ideia pra agora', 'Ideia IdeiaC'], ['O que isso exercita?', 'Exercita ExercitaC'], ['Criar um jogo', 'JogoCasa JogoCasaC JogoFilho JogoFim'], ['Plano Telas Aliadas', 'Plano PlanoC Lembrete'], ['Sempre à mão: a segurança', 'Protege']]],
  ['guia', '6. Onde, quando e como usar', 'O mesmo texto está na pasta do curso, no arquivo FERRAMENTAS.md. Serve para quem grava, para quem programa e para quem atende.', [['As atividades das dez aulas', 'GuiaAulas'], ['As quatro ferramentas', 'GuiaCasa'], ['O que a gente já tem e reaproveita', 'Reuso']]],
  ['treino', '7. Jogo de Treino', '', [['', 'Treino Ponte']]],
]
const PJ = RAIZ + 'out/canvas/project/'; rmSync(RAIZ + 'out/canvas', { recursive: true, force: true }); mkdirSync(PJ, { recursive: true }); existsSync(RAIZ + 'out/project/support.js') && copyFileSync(RAIZ + 'out/project/support.js', PJ + 'support.js')
const BL = existsSync(RAIZ + 'gen/blobs.json') ? JSON.parse(readFileSync(RAIZ + 'gen/blobs.json', 'utf8')) : {}, usa = new Set(), boards = {}, notes = {}, order = [], pages = [], vistas = new Set()
/** Altura do post-it: conta linha por linha, com folga. */
const alt = (t, w, fs) => Math.ceil(t.split('\n').reduce((s, l) => s + Math.max(1, Math.ceil(l.length * fs * .54 / (w - 48))), 0) * fs * 1.45 + 56)
for (const [id, name, topo, filas] of PAG) { let y = 0; pages.push({ id, name }); if (topo) notes[`g-${id}`] = { x: 0, y: -330 - alt(topo, 1440, 28), w: 1440, text: topo, size: 28, fill: 'orange', page: id }
  filas.forEach(([t, l], i) => { const as = l.split(' ').map((a) => by[a] ?? (() => { throw Error('sem tela ' + a) })()); let x = 0, mx = 0
    if (t) notes[`t-${id}-${i}`] = { x: 0, y: y - 250, text: t, kind: 'title1', maxW: Math.max(2800, as.reduce((s, b) => s + b.w + 80, -80)), page: id }
    for (const b of as) { vistas.add(b.arq); const h = H[b.arq], nome = `${b.arq}.dc.html`; if (!h) throw Error('sem altura ' + b.arq)
      writeFileSync(PJ + nome, readFileSync(RAIZ + 'out/project/' + nome, 'utf8').replace(/\/_blob\/([\w.-]+)/g, (m, n) => { usa.add(n); return BL[n] ? `/_blob/${BL[n]}` : m }))
      boards[nome] = { x, y, w: b.w, h, title: b.titulo, page: id }; order.push(nome); let base = y + h; const w = b.w < 500 ? 390 : 760, fs = b.w < 500 ? 20 : 24; let nx = x
      if (b.nota) { const nh = alt(b.nota, w, fs); notes[`n-${b.arq}`] = { x: nx, y: base + 40, w, text: b.nota, size: fs, fill: 'orange', page: id }; if (b.w < 500) base += 40 + nh; else { nx += w + 40; mx = Math.max(mx, base + 40 + nh) } }
      if (b.novo) { const tx = 'Novo no sistema: ' + b.novo, nw = b.w < 500 ? 390 : 600, nh = alt(tx, nw, fs); notes[`s-${b.arq}`] = { x: nx, y: base + 40, w: nw, text: tx, size: fs, fill: 'orange', page: id }; mx = Math.max(mx, base + 40 + nh) }
      mx = Math.max(mx, base); x += b.w + 80 }
    y = Math.ceil(mx) + 420 }) }
const fora = TELAS.filter((t) => !vistas.has(t.arq)).map((t) => t.arq)
writeFileSync(PJ + 'canvas.json', JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'Transformando o vilão em aliado: atividades e tecnologia', launch: { view: 'canvas', page: 'mapa' }, pages, boards, order, notes, designSystems: [] }))
const sem = [...usa].filter((n) => !BL[n]); writeFileSync(RAIZ + 'out/canvas/sem-id.json', JSON.stringify(sem.map((n) => ({ nome: n, arq: ARQ[n] })), null, 1))
console.log(order.length, 'pranchas,', Object.keys(notes).length, 'notas,', pages.length, 'páginas;', usa.size, 'artes,', sem.length, 'sem id'); if (fora.length) console.log('fora das fileiras:', fora.join(' '))
