/** Junta as sete faixas, a Família e o quadro da equipe num canvas só. node gen/canvas.mjs → out/canvas/project */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'; import { fileURLToPath } from 'node:url'
import { TELAS, TODAS, V, T } from './base.mjs'
import { carrega } from './carrega.mjs'
await carrega()
const RZ = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/'), by = Object.fromEntries(TELAS.map((t) => [t.arq, t])), G = (t) => t.split(' ')
const FILAS = [['A página Criar', 'Criar CriarVazio CriarT CriarC'], ['Sonora: as minhas músicas', 'SonGal SonGalVazia SonNova SonGalC'], ['Sonora: fazer a música', 'SonEd SonRitmo SonGrave SonEfeitos SonMix SonLap SonEdT SonEdC'], ['Sonora: terminar, baixar e guardar versões', 'SonFim SonBaixar SonVersoes SonFimC'], ['Meu Computador', 'PcMesa PcMesaC']]
const FAM = [['A página Criar', 'FamCriar FamCriarVazio FamCriarFechado FamCriarC'], ['Sonora', 'FamTroca FamSonGal FamSonEd FamSonMix FamSonEdT FamSonGalC FamSonEdC'], ['Meu Computador', 'FamPc FamPcC']]
/* o que o Guia diz de cada faixa e por que a tela é assim */
const GUIA = {
  faisca: 'O que o Guia diz: não pedir “digitação e ortografia como condição para demonstrar uma ideia”.\nPor que a tela é assim: a criança escolhe pela figura e pela voz. No Sonora ela toca nas cores e a música já nasce com um nome.\nO que melhora: ela entra, cria e termina sozinha, sem precisar ler.',
  explorador: 'O que o Guia diz: “manter a posição dos comandos e evitar muitos painéis abertos”.\nPor que a tela é assim: os cartões novos são iguais aos que já conhece, e o Sonora fica com uma barra só.\nO que melhora: ela sabe onde olhar em todas as ferramentas.',
  construtor: 'O que o Guia diz: “oferecer modelos como possibilidades e permitir transformações”.\nPor que a tela é assim: a lista mostra o que cada ferramenta já libera nesta faixa, e a grade tem uma cor para cada nota.\nO que melhora: ela vê a melodia inteira e muda uma nota de cada vez.',
  inventor: 'O que o Guia diz: não presumir “planejamento extenso” antes de um protótipo.\nPor que a tela é assim: a música pode ter duas partes, e dá para ouvir antes de decidir.\nO que melhora: experimentar fica rápido, e voltar a uma versão anterior também.',
  arquiteto: 'O que o Guia diz: “organização progressiva do espaço de trabalho”.\nPor que a tela é assim: seis cartões iguais, três por fileira. No Sonora entram o Baixo e as três partes.\nO que melhora: a pessoa encontra tudo sem a tela ficar cheia.',
  visionario: 'O que o Guia diz: a pessoa registra decisões e explica os limites delas.\nPor que a tela é assim: as músicas entram no portfólio ao lado das outras criações, e a Mixagem mostra uma coluna por pista.\nO que melhora: ela compara as versões e escolhe com o que ouve.',
  realizador: 'O que o Guia diz: não impor “velocidade de digitação como condição de entrada”.\nPor que a tela é assim: as mesmas ferramentas, com as funções completas e o visual do Arquiteto.\nO que melhora: até oito partes na música e a mesma barra em todas as ferramentas.',
  familia: 'Quem usa: o adulto da casa, para as próprias criações.\nPor que a tela é assim: a página Criar aprovada, com dois cartões a mais. Dentro das ferramentas, a faixa marinha com o seletor e o botão principal azul da Família.\nO que melhora: o nome da ferramenta aparece uma vez só, e o trabalho ganha esse espaço.',
}
const NM = { faisca: '1. Faísca', explorador: '2. Explorador', construtor: '3. Construtor', inventor: '4. Inventor', arquiteto: '5. Arquiteto', visionario: '6. Visionário', realizador: '7. Realizador', familia: '8. Família' }
const PJ = `${RZ}out/canvas/project/`; rmSync(`${RZ}out/canvas`, { recursive: true, force: true }); mkdirSync(PJ, { recursive: true }); existsSync(`${RZ}out/faisca/project/support.js`) && copyFileSync(`${RZ}out/faisca/project/support.js`, PJ + 'support.js')
const BL = existsSync(`${RZ}gen/blobs.json`) ? JSON.parse(readFileSync(`${RZ}gen/blobs.json`, 'utf8')) : {}, usa = new Set(), boards = {}, notes = {}, order = [], pages = [], fora = []
const pagina = (id, nome, f, filas, topo) => {
  const H = JSON.parse(readFileSync(`${RZ}out/${f}/alturas.json`, 'utf8')), vistas = new Set(); let y = 0; pages.push({ id, name: nome })
  if (topo) notes[`g-${id}`] = { x: 0, y: -900, w: 1440, text: topo, size: 28, fill: 'orange', page: id }
  filas.forEach(([t, l], i) => { const as = G(l).filter((a) => { if (!by[a]) throw Error('sem tela ' + a); return by[a].faixas.includes(f) }); if (!as.length) return; let x = 0, mx = 0
    if (t) notes[`t-${id}-${i}`] = { x: 0, y: y - 250, text: t, kind: 'title1', maxW: Math.max(1440, as.reduce((s, a) => s + by[a].w + 80, -80)), page: id }
    for (const a of as) { vistas.add(a); const b = by[a], h = H[a], nome = `${f}-${a}.dc.html`; if (!h) { fora.push(f + ' ' + a + ' sem altura'); continue }
      let s = readFileSync(`${RZ}out/${f}/project/${a}.dc.html`, 'utf8'); s = s.replace(/\/_blob\/([\w.-]+)/g, (m, n) => { usa.add(n); return BL[n] ? `/_blob/${BL[n]}` : m }); writeFileSync(PJ + nome, s)
      boards[nome] = { x, y, w: b.w, h, title: typeof b.titulo === 'object' ? V(f, b.titulo) : b.titulo, page: id }; order.push(nome); let base = y + h
      const nota = typeof b.nota === 'string' ? b.nota : b.nota ? (f === 'familia' ? b.nota.familia : V(f, b.nota)) : ''; if (nota) { const w = b.w < 500 ? 390 : b.w < 900 ? 620 : 760, fs = b.w < 500 ? 20 : 24, nh = Math.ceil(nota.length / ((w - 48) / (fs * .52))) * fs * 1.45 + 60; notes[`n-${f}-${a}`] = { x, y: y + h + 40, w, text: nota, size: fs, fill: 'orange', page: id }; base += 40 + nh }
      mx = Math.max(mx, base); x += b.w + 80 }
    y = Math.ceil(mx) + 420 })
  for (const t of TELAS) if (t.faixas.includes(f) && !vistas.has(t.arq) && !(f === 'equipe')) fora.push(`${f} ${t.arq} fora das fileiras`)
}
pagina('mapa', '0. O que tem aqui', 'equipe', [['', 'Mapa']])
for (const f of [...TODAS, 'familia']) pagina(f, NM[f], f, f === 'familia' ? FAM : FILAS, GUIA[f])
writeFileSync(PJ + 'canvas.json', JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'Criar com seis ferramentas: Sonora e Meu Computador, proposta', launch: { view: 'canvas', page: 'mapa' }, pages, boards, order, notes, designSystems: [] }))
const sem = [...usa].filter((n) => !BL[n]); writeFileSync(`${RZ}out/canvas/sem-id.json`, JSON.stringify(sem.map((n) => ({ nome: n, arq: T.ARQ[n] })), null, 1))
console.log(order.length, 'pranchas,', Object.keys(notes).length, 'notas,', pages.length, 'páginas;', usa.size, 'artes,', sem.length, 'sem id'); if (fora.length) console.log(fora.join('\n'))
