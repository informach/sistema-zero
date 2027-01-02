/** Junta as telas num canvas só. node gen/canvas.mjs → out/canvas/project (e out/canvas/sem-id.json com as artes por enviar) */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { ARQ, RAIZ, TELAS } from './base.mjs'
import { carrega } from './carrega.mjs'

await carrega()
const by = Object.fromEntries(TELAS.map((t) => [t.arq, t])),
  H = JSON.parse(readFileSync(RAIZ + 'out/alturas.json', 'utf8'))
const PAG = [
  [
    'onde',
    '1. Onde elas ficam',
    'O curso tem quatro atividades e três ferramentas.\nA atividade fica dentro da aula e serve pra treinar o que a Vivi acabou de ensinar. A ferramenta fica na página do curso e serve pra usar com o filho, no dia a dia.\nAs aulas 1, 3 e 7 não têm atividade, porque ali ela não ia ajudar.',
    [['A página do curso', 'Curso CursoT CursoC']],
  ],
  [
    'atividades',
    '2. As quatro atividades',
    'Cada uma treina uma coisa que é difícil fazer só ouvindo: achar o que veio antes, acertar o tamanho da espera, escolher um pedido e agir na hora da crise.\nOs casos são novos. Nenhum aparece nos vídeos.\nNinguém lê “errado”. A pessoa vê o que a escolha faz com a criança e pode voltar.',
    [
      ['Aula 2 · O que veio antes?', 'A2Abre A2Quarta A2Fim'],
      ['Aula 2 · no celular e no tablet', 'A2C A2OutraC A2FimC A2T'],
      ['Aula 4 · Quanto ele aguenta hoje?', 'A4Abre A4Demais A4Deu A4Fim'],
      ['Aula 4 · no celular e no tablet', 'A4C A4DemaisC A4FimC A4T'],
      ['Aula 5 · Qual pedido cabe aqui?', 'A5Leo A5Bia A5Fim'],
      ['Aula 5 · no celular e no tablet', 'A5C A5FimC A5T'],
      ['Aula 6 · Treino da hora difícil', 'A6Um A6Tres A6Fim'],
      ['Aula 6 · no celular e no tablet', 'A6C A6FalaC A6FimC A6T'],
    ],
  ],
  [
    'diario',
    '3. Diário das crises',
    'Abre quando a pessoa conclui a aula 2.\nNo meio do cansaço, ninguém lembra direito do que veio antes. Aqui a pessoa anota em três passos, só tocando. Depois de umas duas semanas, o diário mostra o que se repete.',
    [
      ['Anotar uma crise', 'DiarioAntesC DiarioFezC DiarioAjudouC DiarioProntoC'],
      ['O que o diário mostra', 'DiarioPoucoC DiarioC DiarioResumoC'],
      ['No computador e no tablet', 'Diario DiarioT'],
    ],
  ],
  [
    'agora',
    '4. Agora e depois',
    'Abre quando a pessoa conclui a aula 3.\nA família monta, e o filho vê: o que tá acontecendo, quanto falta e o que vem depois.',
    [
      ['Quem aparece nos desenhos', 'AgoraFichaC AgoraQuemC AgoraQuemMocaC'],
      ['Montar', 'AgoraMontaC AgoraOutraC AgoraFotoC AgoraRepeteC AgoraMesmoC'],
      ['O que o filho vê', 'AgoraVeC AgoraPoucoC AgoraTrocaC AgoraVeMocaC AgoraVeT'],
      ['No computador', 'Agora AgoraOutra'],
    ],
  ],
  [
    'hora',
    '5. Na hora da crise',
    'Abre quando a pessoa conclui a aula 6.\nNa calma, a família marca o que funciona com o filho. Na hora, a tela mostra um passo de cada vez.',
    [
      ['Preparar na calma', 'HoraPreparaC HoraPrepara'],
      ['Na hora', 'HoraAbreC HoraP1C HoraP2C HoraP3C HoraP4C HoraT'],
      ['Depois, socorro e quem ajuda', 'HoraPassouC HoraSocorroC HoraMandarC'],
    ],
  ],
  [
    'desenhos',
    '6. Os desenhos do Agora e depois',
    'São 60 figuras, separadas em nove momentos do dia.\nEm todas, alguém aparece fazendo a ação. É uma ideia por figura, com fundo limpo, pra criança olhar e saber o que é mesmo sem ler.\nA ficha do filho diz se é menino ou menina e a idade, e as figuras já aparecem assim. Cada um tem três opções de pele e cabelo.',
    [
      ['Criança', 'RotMenino RotMenina'],
      ['Adolescente', 'RotRapaz RotMoca'],
      ['O teste: sem o nome, no tamanho do celular', 'RotSemNomeC'],
    ],
  ],
]
const PJ = RAIZ + 'out/canvas/project/'
rmSync(RAIZ + 'out/canvas', { recursive: true, force: true })
mkdirSync(PJ, { recursive: true })
existsSync(RAIZ + 'out/project/support.js') &&
  copyFileSync(RAIZ + 'out/project/support.js', PJ + 'support.js')
const BL = existsSync(RAIZ + 'gen/blobs.json')
    ? JSON.parse(readFileSync(RAIZ + 'gen/blobs.json', 'utf8'))
    : {},
  usa = new Set(),
  boards = {},
  notes = {},
  order = [],
  pages = [],
  vistas = new Set()
/** Altura do post-it: conta linha por linha, com folga. */
const alt = (t, w, fs) =>
  Math.ceil(
    t
      .split('\n')
      .reduce((s, l) => s + Math.max(1, Math.ceil((l.length * fs * 0.54) / (w - 48))), 0) *
      fs *
      1.45 +
      56,
  )
for (const [id, name, topo, filas] of PAG) {
  let y = 0
  pages.push({ id, name })
  if (topo)
    notes[`g-${id}`] = {
      x: 0,
      y: -330 - alt(topo, 1440, 28),
      w: 1440,
      text: topo,
      size: 28,
      fill: 'orange',
      page: id,
    }
  filas.forEach(([t, l], i) => {
    const as = l.split(' ').map(
      (a) =>
        by[a] ??
        (() => {
          throw Error('sem tela ' + a)
        })(),
    )
    let x = 0,
      mx = 0
    if (t)
      notes[`t-${id}-${i}`] = {
        x: 0,
        y: y - 250,
        text: t,
        kind: 'title1',
        maxW: Math.max(
          2800,
          as.reduce((s, b) => s + b.w + 80, -80),
        ),
        page: id,
      }
    for (const b of as) {
      vistas.add(b.arq)
      const h = H[b.arq],
        nome = `${b.arq}.dc.html`
      if (!h) throw Error('sem altura ' + b.arq)
      writeFileSync(
        PJ + nome,
        readFileSync(RAIZ + 'out/project/' + nome, 'utf8').replace(
          /\/_blob\/([\w.-]+)/g,
          (m, n) => {
            usa.add(n)
            return BL[n] ? `/_blob/${BL[n]}` : m
          },
        ),
      )
      boards[nome] = { x, y, w: b.w, h, title: b.titulo, page: id }
      order.push(nome)
      let base = y + h
      const w = b.w < 500 ? 390 : 760,
        fs = b.w < 500 ? 20 : 24
      let nx = x
      if (b.nota) {
        const nh = alt(b.nota, w, fs)
        notes[`n-${b.arq}`] = {
          x: nx,
          y: base + 40,
          w,
          text: b.nota,
          size: fs,
          fill: 'orange',
          page: id,
        }
        if (b.w < 500) base += 40 + nh
        else {
          nx += w + 40
          mx = Math.max(mx, base + 40 + nh)
        }
      }
      if (b.novo) {
        const tx = 'Novo no sistema: ' + b.novo,
          nw = b.w < 500 ? 390 : 600,
          nh = alt(tx, nw, fs)
        notes[`s-${b.arq}`] = {
          x: nx,
          y: base + 40,
          w: nw,
          text: tx,
          size: fs,
          fill: 'orange',
          page: id,
        }
        mx = Math.max(mx, base + 40 + nh)
      }
      mx = Math.max(mx, base)
      x += b.w + 80
    }
    y = Math.ceil(mx) + 420
  })
}
const fora = TELAS.filter((t) => !vistas.has(t.arq)).map((t) => t.arq)
writeFileSync(
  PJ + 'canvas.json',
  JSON.stringify({
    v: 3,
    createdOnFiles: { v: 1, at: new Date().toISOString() },
    title: 'Frustrações e crises: atividades e ferramentas',
    launch: { view: 'canvas', page: 'agora' },
    pages,
    boards,
    order,
    notes,
    designSystems: [],
  }),
)
const sem = [...usa].filter((n) => !BL[n])
writeFileSync(
  RAIZ + 'out/canvas/sem-id.json',
  JSON.stringify(
    sem.map((n) => ({ nome: n, arq: ARQ[n] })),
    null,
    1,
  ),
)
console.log(
  order.length,
  'pranchas,',
  Object.keys(notes).length,
  'notas,',
  pages.length,
  'páginas;',
  usa.size,
  'artes,',
  sem.length,
  'sem id',
)
if (fora.length) console.log('fora das fileiras:', fora.join(' '))
