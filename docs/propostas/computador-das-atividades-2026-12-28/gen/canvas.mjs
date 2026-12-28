/** Junta as sete faixas, o quadro da equipe e o Admin num canvas só. node gen/canvas.mjs → out/canvas/project */
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'; import { fileURLToPath } from 'node:url'
import { TELAS, TODAS, V, T } from './pc.mjs'
import { carrega } from './carrega.mjs'
await carrega()
const RZ = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/'), by = Object.fromEntries(TELAS.map((t) => [t.arq, t])), G = (t) => t.split(' ')
const FILAS = [['Chegar pela biblioteca ou pela aula', 'MapaComp MapaMat MapaFin NaAula'], ['O computador e os arquivos', 'Mesa Arquivos Copiar Lixeira Ajustes Mensagens'], ['Procurar e comparar', 'Busca Noticia Fontes'], ['Criar no computador', 'Desenho Texto Slides SlidesApresentar Planilha'], ['Laboratório de Matemática', 'Horta Clima Votos'], ['Compras, banco e mercado', 'Mercado Banco Meta Jornal Investe'], ['Ver como, dica e correção', 'Exemplo Dica Quase Certo Fim'], ['Quando algo não vem', 'SemInternet BuscaVazia NomeRepetido'], ['No tablet e no celular', 'ArquivosT ArquivosC CopiarC MapaC NaAulaC BuscaC DesenhoC PlanilhaC HortaC VotosC MercadoC']]
const ADM = [['Escolher, testar e conferir', 'AdminMissoes AdminTestar AdminConferir'], ['O que falta e como levar para a aula', 'AdminProblema AdminUsar']]
/* o que muda em cada faixa, com o Guia, o motivo de tela e o que melhora */
const GUIA = {
  faisca: 'O que o Guia diz: a criança toca e vê o efeito, guarda e reencontra pela miniatura, e não precisa de “gerenciamento de arquivos, pastas, formatos ou contas”.\nPor que a tela é assim: um programa e uma ação por vez, figuras grandes, tocar em vez de arrastar e a voz do Zappy em todo pedido.\nO que melhora: ela faz a missão sozinha, sem precisar ler.',
  explorador: 'O que o Guia diz: nomear com apoio, salvar e abrir de novo; oferecer “alternativas visuais ao texto, manter a posição dos comandos e evitar muitos painéis abertos”.\nPor que a tela é assim: um programa aberto por vez, comandos sempre no mesmo lugar e nomes prontos para escolher.\nO que melhora: ela entende onde o trabalho ficou e consegue voltar a ele.',
  construtor: 'O que o Guia diz: distinguir o arquivo que ainda dá para mudar do resultado exportado, o que está no computador do que está na nuvem, e comparar fontes com apoio.\nPor que a tela é assim: os passos da missão ficam à vista, e só aparecem os comandos do que está escolhido.\nO que melhora: ela sabe em que passo está e não precisa decifrar uma barra cheia de botões.',
  inventor: 'O que o Guia diz: nomear versões, ver os detalhes do arquivo e testar a recuperação. Organizar arquivos e alternar janelas são conteúdos a ensinar.\nPor que a tela é assim: os detalhes ficam ao lado do arquivo e as duas fontes, lado a lado.\nO que melhora: comparar vira uma coisa que se vê, sem precisar guardar tudo de cabeça.',
  arquiteto: 'O que o Guia diz: “organização progressiva do espaço de trabalho”, permissões, origem e evidências, com teclado e toque.\nPor que a tela é assim: o computador ocupa o palco inteiro, a lista ganha colunas e cada comando mostra o atalho.\nO que melhora: parece uma ferramenta de verdade, com o mesmo visual do resto da faixa.',
  visionario: 'O que o Guia diz: versões, publicação e recuperação, origem e tratamento dos dados, fato e opinião.\nPor que a tela é assim: a mesma base do Arquiteto, com o histórico e as fontes à vista.\nO que melhora: a pessoa justifica com o que está na tela, sem trocar de janela o tempo todo.',
  realizador: 'O que o Guia diz: nomes úteis, versões, e da dúvida à busca, comparando autoria, contexto e data.\nPor que a tela é assim: a mesma base do Visionário, com documentos, compras e contas do dia a dia.\nO que melhora: o treino vale para tarefas que a pessoa vai fazer de verdade.',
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
pagina('admin', '8. Admin', 'equipe', ADM)
writeFileSync(PJ + 'canvas.json', JSON.stringify({ v: 3, createdOnFiles: { v: 1, at: new Date().toISOString() }, title: 'O computador das atividades nas sete faixas, proposta', launch: { view: 'canvas', page: 'mapa' }, pages, boards, order, notes, designSystems: [] }))
const sem = [...usa].filter((n) => !BL[n]); writeFileSync(`${RZ}out/canvas/sem-id.json`, JSON.stringify(sem.map((n) => ({ nome: n, arq: T.ARQ[n] })), null, 1))
console.log(order.length, 'pranchas,', Object.keys(notes).length, 'notas,', pages.length, 'páginas;', usa.size, 'artes,', sem.length, 'sem id'); if (fora.length) console.log(fora.join('\n'))
