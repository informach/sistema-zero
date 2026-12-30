/** Junta as telas num canvas só. node gen/canvas.mjs → out/canvas/project (e out/canvas/sem-id.json com as artes por enviar) */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'
import { TELAS, ARQ, RAIZ } from './base.mjs'; import { carrega } from './carrega.mjs'
await carrega()
const by = Object.fromEntries(TELAS.map((t) => [t.arq, t])), H = JSON.parse(readFileSync(RAIZ + 'out/alturas.json', 'utf8'))
const PAG = [
  ['mapa', '0. O que tem aqui', '', [['', 'Mapa']]],
  ['guia', '1. Onde, quando e como usar', 'Este é o guia das ferramentas. Serve para quem grava, para quem programa e para quem atende a família.\nO mesmo texto está na pasta do curso, no arquivo FERRAMENTAS.md, e na página “Como usar” que a pessoa abre no aplicativo.', [['As atividades das dez aulas', 'GuiaAulas'], ['No vídeo, em casa e depois do curso', 'GuiaCasa'], ['Como a pessoa lê isso no aplicativo', 'ComoUsar']]],
  ['aulas13', '2. Aulas 1 a 3', 'As aulas 1, 2 e 3 já estavam revisadas. Aqui a mudança é na atividade: menos leitura, mais experiência, e o resultado de uma entra na outra.\nA criança aparece pelo símbolo que a pessoa escolhe, como Estrela. O nome dela não é pedido.', [['Aula 1 · Mapa de interesses do meu filho', 'A1Hoje A1Mapa A1MapaC'], ['Aula 2 · O que entrou em ação?', 'A2Pedido A2Fim A2C'], ['Aula 3 · Três jeitos de participar', 'A3Rodada A3Fim A3C']]],
  ['aulas47', '3. Aulas 4 a 7', 'Quatro usos da tela: assistir, jogar, conversar e pesquisar. Em cada um, a pessoa faz o que o filho faz e descobre onde pode entrar.', [['Aula 4 · Assiste comigo?', 'A4Video A4Tres A4C'], ['Aula 5 · Uma rodada do seu lado', 'A5Curva A5C'], ['Aula 6 · Quem tá do outro lado?', 'A6Chamada A6Recado A6C'], ['Aula 7 · Dá pra concluir isso?', 'A7Corredor A7IA A7C']]],
  ['aulas810', '4. Aulas 8 a 10', 'O quinto uso é criar. Depois de criar um jogo para o filho, a pessoa monta o plano da própria casa.', [['Aula 8 · Ateliê de ideias', 'A8Ideia A8Versoes A8C'], ['Aula 9 · O esconderijo do filhote', 'A9Criar A9JogarC A9Fim'], ['Aula 10 · Plano Telas Aliadas', 'A10Plano A10Pronto A10C']]],
  ['video', '5. O vídeo', 'O roteiro continua o mesmo. O que muda é a pessoa participar no meio dele, e não só no fim.', [['O vídeo para e pergunta', 'VPergunta VPerguntaC'], ['Onde o vídeo para', 'GuiaPausas'], ['Só ouvir', 'VOuvir']]],
  ['casa', '6. Para usar em casa', 'O curso deixa de ser só para assistir. Ele vira uma ajuda para a hora em que a coisa acontece.\nCada ferramenta diz quando usar, e a pessoa pode começar pela situação, sem saber o nome dela.', [['A página do curso', 'Curso Casa CasaC'], ['Ideia pra agora', 'Ideia IdeiaC'], ['Raio-X', 'RaioX RaioXC'], ['Me ajuda com um momento', 'Momento MomentoC'], ['Criar um jogo', 'Jogo'], ['Contar como foi', 'Contar ContarC'], ['Aconteceu algo estranho', 'Protege']]],
  ['resultado', '7. O que mudou', 'É onde a pessoa enxerga que valeu a pena, com as respostas e as descobertas dela.', [['O que mudou por aqui', 'Mudou MudouC'], ['As quatro semanas depois', 'Lembra']]],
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
