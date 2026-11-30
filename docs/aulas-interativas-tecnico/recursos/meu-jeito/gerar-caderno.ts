/**
 * Passo a passo do projeto de "O Jogo do Meu Jeito" (extra do Construtor, reescrito em 29/11/2026),
 * na receita do caderno visual (`../caderno-visual/README.md`): as folhas do Pinta no molde de "Meu
 * primeiro desenho no Pinta" (prints da aula com marcas numeradas e os cards das ferramentas com o
 * botão da tela) e as do Estúdio no molde dos Poderes do Construtor (o esquema dos encaixes que
 * mudaram desde a etapa anterior, desenhado dos próprios projetos do curso por
 * `../construtor-base/blocos.ts`).
 *
 * Todo texto que a criança lê mora em `caderno-conteudo.json` (montado da aula por
 * `montar-caderno.ts`): aqui ficam só a composição, as cenas do jogo, os prints e a capa. O gerador
 * recusa um JSON que não seja o que a aula monta hoje, um kicker com a parte errada e um card de
 * ferramenta com nome que não é o da tela.
 *
 * As cenas do jogo juntam o cenário, as naves e as pedras do projeto do curso; a nave e a pedra
 * desenhadas são as dos prints (`desenhos.ts`). Os prints e as caixas das marcas ficam em `telas/`
 * (`capturar-telas.ts`). A capa (`caderno-visual/arte/capa-meu-jeito.jpg`) sai de `gerar-capa.ts`.
 *
 * Gerar e conferir: `bun gerar-caderno.ts` e depois `node renderizar-caderno.mjs`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COPY } from '../../../../packages/pinta/src/core/copy'
import { FONTE as baloo } from '../../../../packages/studio/src/official-extensions/gameUiFonts/baloo2'
import { FONTE as nunito } from '../../../../packages/studio/src/official-extensions/gameUiFonts/nunito'
import { jeitoAulas } from '../../qa/gerar-meu-jeito'
import { type JeitoEtapa, projetoJeito } from '../../qa/meu-jeito-projeto'
import {
  arteDoCurso,
  cabecalho,
  caixa,
  capaHtml,
  cssDoCaderno,
  entrega,
  icone,
  nota,
  paragrafos,
  passo,
  rodape,
} from '../caderno-visual/visual'
import { B, desenhosDaMudanca } from '../construtor-base/blocos'
import { naveSvg, pedraSvg } from './desenhos'
import { ARQUIVO_DO_CONTEUDO, conteudoDoCaderno } from './montar-caderno'

type Cena =
  | 'jogo-trilha'
  | 'jogo-nave'
  | 'jogo-meu-jeito'
  | 'nave'
  | 'nave-fogo'
  | 'pedra'
  | 'pedra-chama'
type Marca = { n: string; alvo: string; text: string }
type Item = {
  kind: string
  title?: string
  text?: string
  tone?: string
  number?: number
  list?: string[]
  layout?: string
  before?: JeitoEtapa
  after?: JeitoEtapa
  focus?: string[]
  days?: { kicker: string; title: string; text: string; pages: string }[]
  images?: { scene: Cena; caption: string }[]
  screens?: { image: string; caption: string; marks: Marca[] }[]
  tools?: { image?: string; title: string; text: string }[]
}
type Pagina = {
  id: string
  aula?: number
  secao?: string
  scene?: Cena
  kicker: string
  title: string
  subtitle: string
  items: Item[]
}
type Conteudo = ReturnType<typeof conteudoDoCaderno> & { paginas: Pagina[] }
type Caixa = { x: number; y: number; w: number; h: number }

const root = resolve(import.meta.dir, '../../../..')
const conteudo = JSON.parse(readFileSync(ARQUIVO_DO_CONTEUDO, 'utf8')) as Conteudo
const marcas = JSON.parse(
  readFileSync(resolve(import.meta.dir, 'telas/marcas.json'), 'utf8'),
) as Record<string, { largura: number; altura: number; caixas: Record<string, Caixa> }>
const pages = conteudo.paginas
const fontes = `@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${nunito.base64}) format('woff2');font-weight:400 800}
@font-face{font-family:'Baloo 2';src:url(data:font/woff2;base64,${baloo.base64}) format('woff2');font-weight:400 800}`
const arte = arteDoCurso('capa-meu-jeito.jpg')

/** Um print do Pinta (`telas/`), como data URL. */
function tela(arquivo: string): string {
  const tipo = arquivo.endsWith('.png') ? 'png' : 'jpeg'
  if (!marcas[arquivo]) throw new Error(`Print sem registro em telas/marcas.json: ${arquivo}`)
  const dados = readFileSync(resolve(import.meta.dir, 'telas', arquivo)).toString('base64')
  return `data:image/${tipo};base64,${dados}`
}

// ── O caderno acompanha a aula real ──────────────────────────────────────────
if (JSON.stringify(conteudoDoCaderno()) !== JSON.stringify(conteudo))
  throw new Error('caderno-conteudo.json está velho: rode montar-caderno.ts.')
const aulas = jeitoAulas()
for (const page of pages) {
  if (!page.secao) continue
  const aula = aulas.find((a) => a.numero === page.aula)
  if (!aula) throw new Error(`${page.id}: aula desconhecida (${page.aula})`)
  const m = page.kicker.match(/^Aula (\d) · Parte (\d+) · /)
  if (!m || Number(m[1]) !== aula.numero) throw new Error(`${page.id}: o kicker diz outra aula.`)
  const parte = aula.trechos.findIndex((t) => t.key === page.secao) + 1
  if (parte !== Number(m[2]))
    throw new Error(`${page.id}: a seção ${page.secao} é a Parte ${parte} da aula, não a ${m[2]}.`)
}
// Os cards das ferramentas e as marcas usam os nomes da tela: os do Pinta e os do bloco.
const rotulosDaTela = new Set<string>(['Expandir', 'Reduzir', 'Enviar meu desenho'])
const juntar = (v: unknown) => {
  if (typeof v === 'string') rotulosDaTela.add(v.replace(/\s*\(.*\)$/, ''))
  else if (v && typeof v === 'object') Object.values(v).forEach(juntar)
}
juntar(COPY)
const blocoDoPinta = readFileSync(
  resolve(root, 'packages/member-shell/src/components/pinta/pinta-block.tsx'),
  'utf8',
)
if (!blocoDoPinta.includes("{expanded ? 'Reduzir' : 'Expandir'}"))
  throw new Error('O Expandir do bloco de Pinta mudou: confira os cards e os prints.')
for (const page of pages)
  for (const item of page.items) {
    for (const t of item.tools ?? [])
      if (!rotulosDaTela.has(t.title))
        throw new Error(`${page.id}: o card ${t.title} não tem um nome da tela.`)
    for (const s of item.screens ?? [])
      for (const m of s.marks)
        for (const [, b] of m.text.matchAll(/<b>([^<]+)<\/b>/g))
          if (!rotulosDaTela.has(b ?? ''))
            throw new Error(`${page.id}: a marca cita ${b}, que não é um nome da tela.`)
  }
const semBotao = pages.flatMap((p) =>
  p.items.flatMap((i) => (i.tools ?? []).filter((t) => !t.image).map((t) => `${p.id}: ${t.title}`)),
)
if (semBotao.length) throw new Error(`Cards sem o recorte do botão: ${semBotao.join(', ')}`)

// ── As cenas ─────────────────────────────────────────────────────────────────
const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
const assets = new Map(
  (projetoJeito('nave', { arte: false }).assets ?? []).map((a) => [a.name, a.dataUrl]),
)
const imagem = (nome: string) => {
  const url = assets.get(nome)
  if (!url) throw new Error(`Imagem ausente no projeto: ${nome}`)
  return url
}
/** O palco do jogo (800 × 480): o cenário, três pedras, um laser e a nave embaixo. */
function cenaDoJogo(tipo: 'jogo-trilha' | 'jogo-nave' | 'jogo-meu-jeito', recorte: string): string {
  const cenario = imagem(tipo === 'jogo-trilha' ? 'cenario-aurora' : 'cenario-nebulosa')
  const nave = tipo === 'jogo-trilha' ? imagem('nave-falcao-azul') : svgUrl(naveSvg(1))
  const pedra = (q: 0 | 1) =>
    tipo === 'jogo-meu-jeito' ? svgUrl(pedraSvg(q)) : imagem('asteroide-rocha-lunar')
  const lado = tipo === 'jogo-meu-jeito' ? 60 : 48
  const corpo = [
    `<image href="${cenario}" x="0" y="0" width="800" height="480" preserveAspectRatio="xMidYMid slice"/>`,
    `<image href="${pedra(0)}" x="250" y="185" width="${lado}" height="${lado}"/>`,
    `<image href="${pedra(1)}" x="470" y="160" width="${lado}" height="${lado}"/>`,
    `<image href="${pedra(0)}" x="545" y="270" width="${lado}" height="${lado}"/>`,
    `<image href="${imagem('laser-ciano')}" x="395" y="300" width="10" height="28"/>`,
    `<image href="${nave}" x="372" y="360" width="56" height="64" preserveAspectRatio="none" style="image-rendering:pixelated"/>`,
  ].join('')
  const [, , largura, altura] = recorte.split(' ')
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="${recorte}">${corpo}</svg>`,
  )
}
const CENAS: Record<Cena, { src: string; enquadre: string }> = {
  'jogo-trilha': { src: cenaDoJogo('jogo-trilha', '150 150 500 280'), enquadre: 'center' },
  'jogo-nave': { src: cenaDoJogo('jogo-nave', '150 150 500 280'), enquadre: 'center' },
  'jogo-meu-jeito': { src: cenaDoJogo('jogo-meu-jeito', '150 150 500 280'), enquadre: 'center' },
  nave: { src: tela('cena-nave.jpg'), enquadre: 'center' },
  'nave-fogo': { src: tela('cena-nave-fogo.jpg'), enquadre: 'center' },
  pedra: { src: tela('cena-pedra.jpg'), enquadre: 'center' },
  'pedra-chama': { src: tela('cena-pedra-chama.jpg'), enquadre: 'center' },
}
/** As cenas da abertura: a faixa larga do jogo. */
const VISTAS: Partial<Record<Cena, string>> = {
  'jogo-trilha': cenaDoJogo('jogo-trilha', '120 90 560 340'),
  'jogo-meu-jeito': cenaDoJogo('jogo-meu-jeito', '120 90 560 340'),
}
/** A miniatura de cada aula no "Encontre seu passo". */
const miniatura = (n: number) => {
  const nave = `<img src="${svgUrl(naveSvg(1))}" alt="">`
  const pedra = `<img src="${svgUrl(pedraSvg(0))}" alt="">`
  if (n === 1) return `<img src="${imagem('cenario-nebulosa')}" alt="" class="indice-cenario">`
  if (n === 8) return nave + pedra
  return [2, 3, 6].includes(n) ? nave : pedra
}

// ── As peças da página ───────────────────────────────────────────────────────
const escapar = (t: string) =>
  t.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
/** O caminho da paleta escrito na aula ("(Jogo 2D → Sprites → Animação)") ganha a cor de caminho. */
const comCaminho = (t: string) =>
  t.replace(/Jogo 2D → [^)]+/g, (c) => `<span class="caminho">${c}</span>`)
/** Um texto da aula (passos e testes): escapado, com os botões em negrito e o caminho em cor. */
const daAula = (t: string) =>
  comCaminho(
    escapar(t).replace(
      /\b(Expandir|Entendi!|Enviar meu desenho|Verificar projeto|Rodar de novo|Reduzir|Desfazer|Fechar|Compartilhar|Publicar|Concluir aula)(?=[\s.,:;!]|$)/g,
      '<b>$1</b>',
    ),
  ).replace(/confirme em Enviar\b/g, 'confirme em <b>Enviar</b>')

function boxStyle(item: Item): { tom: 'azul' | 'amarelo' | 'lilas'; icone: string } {
  if (item.tone === 'experience') return { tom: 'amarelo', icone: 'controle' }
  return { tom: 'azul', icone: 'livro' }
}

function indexCards(item: Item): string {
  const aulas = (item.days ?? [])
    .map(
      (d, i) =>
        `<div class="indice-dia"><div class="indice-mini">${miniatura(i + 1)}</div><div class="indice-dia-texto"><div class="kicker">${d.kicker}</div><h3>${d.title}</h3><p>${d.text}</p><p class="indice-paginas">${d.pages}</p></div></div>`,
    )
    .join('')
  return `<div class="indice-dias">${aulas}</div>`
}

function views(item: Item): string {
  const figuras = (item.images ?? [])
    .map(
      (v) =>
        `<figure class="vista"><div class="vista-img" role="img" aria-label="${conteudo.cenas[v.scene]}" style="background-image:url(${VISTAS[v.scene] ?? CENAS[v.scene].src})"></div><figcaption>${v.caption}</figcaption></figure>`,
    )
    .join(`<span class="vista-seta">${icone('setas', 'vista-seta-icone')}</span>`)
  return `<div class="vistas">${figuras}</div>`
}

/** Os prints, em cartões, com a marca numerada sobre o controle e a legenda de cada número. */
function screens(item: Item): string {
  const figuras = (item.screens ?? [])
    .map((t) => {
      const caixas = marcas[t.image]?.caixas ?? {}
      const sobre = t.marks
        .map((m) => {
          const c = caixas[m.alvo]
          if (!c) throw new Error(`Marca sem caixa: ${t.image}/${m.alvo}`)
          const [w, h] = [c.w + 1.2, c.h + 3.6]
          // Na faixa baixa e larga, o número fica centrado em cima do botão; nos outros, no canto.
          const num =
            item.layout === 'faixa'
              ? `left:${c.x}%;top:${c.y - h / 2}%`
              : `left:${Math.min(c.x + w / 2, 97)}%;top:${Math.min(c.y + h / 2, 92)}%`
          return `<span class="tela-alvo" style="left:${c.x - w / 2}%;top:${c.y - h / 2}%;width:${w}%;height:${h}%"></span><span class="tela-num" style="${num}">${m.n}</span>`
        })
        .join('')
      const legenda = t.marks
        .map((m) => `<li><span class="legenda-num">${m.n}</span><span>${m.text}</span></li>`)
        .join('')
      return `<figure class="tela"><div class="tela-print"><img src="${tela(t.image)}" alt="${t.caption}">${sobre}</div><div class="tela-texto"><figcaption>${t.caption}</figcaption><ol class="legenda">${legenda}</ol></div></figure>`
    })
    .join('')
  return `<h3 class="titulo-secao">${icone('tela', 'titulo-icone')}${item.title ?? ''}</h3><div class="telas telas--${item.layout ?? 'um'}">${figuras}</div>`
}

/** Os cards das ferramentas: o botão como está na tela, o nome e o que ele faz. */
function tools(item: Item): string {
  const cards = (item.tools ?? [])
    .map(
      (t) =>
        `<div class="ferramenta"><div class="ferramenta-botao">${t.image ? `<img src="${tela(t.image)}" alt="${t.title}">` : ''}<h3>${t.title}</h3></div><p>${t.text}</p></div>`,
    )
    .join('')
  return `<h3 class="titulo-secao">${icone('brilho', 'titulo-icone')}${item.title ?? ''}</h3><div class="ferramentas">${cards}</div>`
}

/** O esquema dos encaixes que mudaram desde a etapa anterior, um por área. */
function drawing(item: Item): string {
  if (!item.before || !item.after) throw new Error('Esquema sem etapas')
  const desenhos = desenhosDaMudanca(
    projetoJeito(item.before),
    projetoJeito(item.after),
    item.focus ?? [],
  )
  if (!desenhos.length) throw new Error(`Nada mudou de ${item.before} para ${item.after}`)
  return desenhos.map((d) => B.esquema(item.title ?? '', d.area, d.html)).join('')
}

/** Os testes levam os botões em negrito; o que investigar (os nomes das metas) não tem botão. */
const lista = (itens: string[], comBotoes = true) =>
  `<ul class="lista">${itens.map((t) => `<li>${comBotoes ? daAula(t) : escapar(t)}</li>`).join('')}</ul>`

function renderItem(item: Item): string {
  if (item.kind === 'drawing') return drawing(item)
  if (item.kind === 'index') return indexCards(item)
  if (item.kind === 'views') return views(item)
  if (item.kind === 'screens') return screens(item)
  if (item.kind === 'tools') return tools(item)
  const text = item.text ?? ''
  if (item.kind === 'text') return `<div class="texto">${paragrafos(text)}</div>`
  if (item.kind === 'note') return nota(text)
  if (item.kind === 'step') return passo(String(item.number), '', daAula(text))
  if (item.kind === 'tests')
    return caixa({
      tom: 'amarelo',
      icone: 'olho',
      titulo: item.title,
      html: lista(item.list ?? []),
    })
  if (item.kind === 'delivery') return entrega(item.title ?? '', text)
  if (item.kind === 'box')
    return caixa({
      ...boxStyle(item),
      titulo: item.title,
      html: item.list ? lista(item.list, false) : text,
    })
  throw new Error(`Item desconhecido no caderno: ${item.kind}`)
}

/** A cor de cada folha: a nave (pixel) no verde-água do curso, a pedra no roxo, o Estúdio no azul. */
function tema(page: Pagina): string {
  if (page.id === 'pinta-vetor' || page.aula === 4 || page.aula === 5) return 'tema-roxo'
  if (page.id === 'pinta-pixel' || page.aula === 2 || page.aula === 3) return ''
  return 'tema-azul'
}

// ── As folhas ────────────────────────────────────────────────────────────────
const montadas = pages.map((page) => {
  const body = page.items.map(renderItem).join('')
  const topo =
    page.id === 'abertura'
      ? `<div class="abertura"><div class="kicker">${page.kicker}</div><h2>${page.title}</h2><p>${page.subtitle}</p></div>`
      : cabecalho({
          cena: CENAS[page.scene ?? 'jogo-meu-jeito'].src,
          alt: conteudo.cenas[page.scene ?? 'jogo-meu-jeito'],
          kicker: page.kicker,
          titulo: page.title,
          resumo: escapar(page.subtitle),
          enquadre: CENAS[page.scene ?? 'jogo-meu-jeito'].enquadre,
        })
  return {
    id: page.id,
    html: (numero: string) =>
      `<section class="page ${tema(page)}" data-id="${page.id}"><div class="inner">${topo}<div class="content">${body}</div></div>${rodape(conteudo.curso, numero)}</section>`,
  }
})
function pageNumber(id: string): number {
  const index = montadas.findIndex((sheet) => sheet.id === id)
  if (index < 0) throw new Error(`Página citada no caderno não existe: ${id}`)
  return index + 2
}
/** `{{pagina:id}}` é a folha; `{{ultima-pagina:id}}`, a última folha da parte, com a continuação. */
const withPages = (text: string) =>
  text
    .replace(/\{\{pagina:([a-z0-9-]+)\}\}/g, (_, id: string) => String(pageNumber(id)))
    .replace(/\{\{ultima-pagina:([a-z0-9-]+)\}\}/g, (_, id: string) =>
      String(
        montadas.some((s) => s.id === `${id}-continua`)
          ? pageNumber(`${id}-continua`)
          : pageNumber(id),
      ),
    )
const total = montadas.length + 1
const cover = capaHtml({ arte, iconeSelo: 'mapa', ...conteudo.capa, tema: 'capa--jeito' })
/** Os nomes das imagens e das folhas não quebram no hífen: só no texto, nunca nas tags. */
const semQuebra = (html: string) =>
  html.replace(
    />([^<]+)</g,
    (_, texto: string) =>
      `>${texto.replace(/\b((?:minha|nave|cenario|asteroide)-[a-z-]+[a-z])\b/g, '<span class="sem-quebra">$1</span>')}<`,
  )
const body = semQuebra(
  montadas.map((sheet, index) => withPages(sheet.html(`${index + 2} / ${total}`))).join('\n'),
)
// Cores do curso: o verde-água da nave desenhada nos destaques, a tinta azul-noite do espaço nos
// títulos, o roxo da nebulosa no painel da capa e no envio, e o laranja do fogo do motor na faixa.
const cursoCss = `
body { --fundo: #f6fafb; --tinta: #14203f; --texto: #3c4658; --destaque: #157a82; --destaque-claro: #dff2f3; --caminho: #3d5ce0;
  --entrega-fundo: #2a1f5c; --entrega-borda: #2a1f5c; --entrega-texto: #ffffff; --entrega-rotulo: #ffd23f; --entrega-forte: #ffd23f; }
.capa--jeito { --capa-painel: #2a1f5c; --capa-painel-fundo: linear-gradient(#33246e, #140f33); --capa-amarelo: #ffd23f; --capa-frase: #d9d2ff; --selo-fundo: #e8692b; --selo-topo: 606px; --selo-altura: 62px; --selo-largura: 540px; --selo-letra: 27px; --titulo-topo: 692px; --frase-largura: 500px; }
.abertura { margin-bottom: 4mm; }
.abertura h2 { font-size: 28pt; margin: 1mm 0 1mm; }
.abertura p { font-size: 13pt; font-weight: 800; color: var(--tinta); }
.titulo-icone { width: 5.4mm; height: 5.4mm; color: var(--destaque); flex: none; }
.titulo-secao { display: flex; align-items: center; gap: 2.4mm; }
.lista { margin: 0; padding-left: 5mm; display: grid; gap: 1.2mm; }
.lista li { line-height: 1.4; }
.vistas { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 2mm; align-items: center; }
.vista { margin: 0; background: #fff; border: 1px solid #d9e4ea; border-radius: 16px; padding: 2.6mm; box-shadow: 0 4px 14px #14203f10; }
.vista-img { height: 44mm; border-radius: 10px; background-size: cover; background-position: center; }
.vista figcaption { font-size: 9.8pt; font-weight: 800; color: var(--tinta); text-align: center; margin-top: 1.6mm; }
.vista-seta { color: var(--destaque); }
.vista-seta-icone { width: 6mm; height: 6mm; }
.indice-dias { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3mm; }
.indice-dia { display: flex; align-items: flex-start; gap: 3mm; border-radius: 14px; padding: 3mm 3.4mm; border: 1px solid #c6e3e5; background: #e7f4f5; }
.indice-dia-texto { flex: 1; min-width: 0; }
.indice-dia h3 { font-size: 12.4pt; margin: .6mm 0 1mm; line-height: 1.15; }
.indice-dia p { font-size: 9pt; font-weight: 600; line-height: 1.35; }
.indice-dia .indice-paginas { margin-top: 1.4mm; font-weight: 800; color: var(--destaque); }
.indice-mini { flex: none; width: 17mm; display: flex; flex-wrap: wrap; gap: 1mm; justify-content: center; background: #fff; border-radius: 10px; padding: 1.4mm; border: 1px solid #c6e3e5; }
.indice-mini img { width: 14mm; height: 14mm; image-rendering: pixelated; }
.indice-mini img + img { width: 12mm; height: 12mm; }
.indice-mini .indice-cenario { width: 14mm; height: 14mm; object-fit: cover; border-radius: 6px; image-rendering: auto; }
/* Os prints do Pinta, com as marcas e a legenda. */
.telas { display: grid; gap: 3mm; align-items: start; }
.telas--dois { grid-template-columns: .8fr 1.2fr; }
.tela { margin: 0; background: #fff; border: 1px solid #d9e4ea; border-radius: 14px; padding: 2mm 2mm 2.4mm; }
.tela-print { position: relative; border-radius: 9px; border: 1px solid #e0e6ea; }
.tela-print img { display: block; width: 100%; border-radius: 8px; }
.tela figcaption { margin: 1.8mm 1mm 0; font-size: 9.2pt; font-weight: 800; color: var(--texto); line-height: 1.3; }
.telas--lado .tela { display: grid; grid-template-columns: minmax(0, 1fr) 47mm; gap: 3.4mm; align-items: center; padding: 2.4mm 3.4mm 2.4mm 2.4mm; }
.telas--lado figcaption { margin: 0 0 2.4mm; }
.telas--lado .legenda { flex-direction: column; gap: 1.7mm; margin: 0; }
.telas--lado .legenda li { align-items: flex-start; }
.tela-alvo { position: absolute; border: 2.2px solid var(--destaque); border-radius: 7px; box-shadow: 0 0 0 2px #ffffffd9; }
.tela-num { position: absolute; transform: translate(-30%, -30%); width: 6mm; height: 6mm; display: grid; place-items: center; border-radius: 50%; background: var(--destaque); color: #fff; font-family: 'Baloo 2', Arial, sans-serif; font-weight: 800; font-size: 10pt; border: 2px solid #fff; }
/* A faixa Spritesheet é baixa e larga: a marca fica em cima do botão, e o número acima dele. */
.telas--faixa .tela-num { transform: translate(-50%, -115%); }
.telas--faixa .tela-print { margin-top: 5mm; }
.legenda { list-style: none; margin: 1.8mm 1mm 0; padding: 0; display: flex; flex-wrap: wrap; gap: 1.4mm 4mm; }
.legenda li { display: flex; align-items: center; gap: 1.6mm; font-size: 9.6pt; font-weight: 700; color: var(--texto); line-height: 1.3; }
.legenda-num { flex: none; width: 5.2mm; height: 5.2mm; display: grid; place-items: center; border-radius: 50%; background: var(--destaque); color: #fff; font-family: 'Baloo 2', Arial, sans-serif; font-weight: 800; font-size: 9pt; }
/* Os cards das ferramentas: o botão como está na tela, o nome e o que ele faz. */
.ferramentas { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 2mm; }
.ferramenta { background: #fff; border: 1px solid #d9e4ea; border-radius: 12px; padding: 2mm 2.4mm 2.2mm; }
.ferramenta-botao { display: flex; flex-wrap: wrap; align-items: center; gap: 1mm 2mm; margin-bottom: 1mm; }
.ferramenta-botao img { height: 7mm; width: auto; max-width: 100%; }
.ferramenta h3 { font-family: 'Baloo 2', Arial, sans-serif; font-size: 11pt; line-height: 1.1; }
.ferramenta p { font-size: 8.8pt; font-weight: 600; line-height: 1.32; color: var(--texto); text-wrap: pretty; }
/* As folhas das partes: os passos, o teste e o envio mais juntos que nas folhas de abertura. */
.content { gap: 3.4mm; }
.passo-numero { width: 8.4mm; height: 8.4mm; font-size: 13pt; }
.passo-corpo { padding-top: .6mm; }
.sem-quebra { white-space: nowrap; }
/* Os esquemas mais altos ficam um pouco menores, para o teste e o envio caberem na folha. */
[data-id="aula-1-titulo"] .esquema-painel > * { zoom: .76; }
[data-id="aula-1-titulo"] .content { gap: 2.2mm; }
.cabecalho-cena { position: relative; overflow: hidden; background: #e9eef6; }
.cabecalho-cena img { position: absolute; inset: 0; }
`
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Passo a passo do projeto - ${conteudo.curso}</title><style>${cssDoCaderno(fontes)}\n${cursoCss}</style></head><body>${cover}${body}</body></html>`
if (html.includes('{{')) throw new Error('Campo do caderno sem preencher.')
const pasta = 'tmp/pdfs/meu-jeito'
const out = resolve(root, pasta)
mkdirSync(out, { recursive: true })
writeFileSync(resolve(out, 'caderno.html'), html)
writeFileSync(
  resolve(out, 'cores-estudio.json'),
  JSON.stringify(Object.fromEntries(B.usadas), null, 2),
)
console.log(`${total} páginas preparadas em ${pasta}/caderno.html`)
