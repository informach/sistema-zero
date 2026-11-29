/**
 * Passo a passo do projeto de "Minha primeira peça" (extra do Construtor), na receita do caderno
 * visual (`../caderno-visual/README.md`), no molde do gerador de "A Tartaruga".
 *
 * Todo texto que a criança lê mora em `caderno-conteudo.json`: aqui ficam só a composição, os
 * desenhos e o esquema dos encaixes. Este curso não tem ilustração própria: o foguete da capa e
 * das cenas é desenhado aqui, de frente, a partir do PRÓPRIO modelo do Molda do gabarito
 * (`qa/minha-peca-projeto.ts`: as peças, os lugares, os tamanhos e as cores da paleta), e a cena
 * do jogo junta o chão, a base dourada e o foguete com as medidas do projeto da Aula 2. O esquema
 * dos encaixes usa as cores dos blocos do Jogo 3D do Estúdio.
 *
 * O caderno acompanha a aula real (`qa/minha-peca-conteudo.ts`): cada folha de parte diz a aula e
 * a seção, e o gerador confere que o "Aula N · Parte M" do kicker é o dessa seção e que cada envio
 * fecha como a parte de entrega da aula fecha (Modelo enviado! e Concluir aula na Aula 1, Projeto
 * enviado! e Próxima parte na Aula 2).
 *
 * Gerar e conferir: `bun gerar-caderno.ts` e depois `node renderizar-caderno.mjs`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { resolvePaletteColors } from '../../../../packages/molda/src/core/sanitize'
import { FRAME_BLOCKS } from '../../../../packages/studio/src/blockly/blocks/frames'
import { VALUE_BLOCKS } from '../../../../packages/studio/src/blockly/blocks/values'
import { gameThreeDBlocks } from '../../../../packages/studio/src/official-extensions/game-3d/blocks'
import { FONTE as baloo } from '../../../../packages/studio/src/official-extensions/gameUiFonts/baloo2'
import { FONTE as nunito } from '../../../../packages/studio/src/official-extensions/gameUiFonts/nunito'
import { minhaPecaAulas } from '../../qa/minha-peca-conteudo'
import {
  ACHEI,
  BASE,
  LUGAR_DA_PECA,
  moldaDaPeca,
  OBJETO_PECA,
  TAMANHO_DA_PECA,
  VAGA_PECA,
} from '../../qa/minha-peca-projeto'
import {
  cabecalho,
  caixa,
  capaHtml,
  criarBlocos,
  cssDoCaderno,
  entrega,
  icone,
  nota,
  paragrafos,
  passo,
  rodape,
  secao,
} from '../caderno-visual/visual'

type Cena = 'foguete' | 'jogo'
type Item = {
  kind: string
  title?: string
  text?: string
  tone?: string
  name?: string
  days?: { kicker: string; title: string; text: string; pages: string; scene: Cena }[]
  images?: { scene: Cena; caption: string }[]
}
type Pagina = {
  id: string
  secao?: string
  aula?: 'aula-1' | 'aula-2'
  scene?: Cena
  kicker: string
  title: string
  subtitle: string
  items: Item[]
}
type Conteudo = {
  curso: string
  capa: { linha1: string; linha2: string; frase: string; fraseBaixo: string }
  cenas: Record<Cena, string>
  paginas: Pagina[]
}

const root = resolve(import.meta.dir, '../../../..')
const conteudo = JSON.parse(
  readFileSync(resolve(import.meta.dir, 'caderno-conteudo.json'), 'utf8'),
) as Conteudo
const pages = conteudo.paginas
const fontes = `@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${nunito.base64}) format('woff2');font-weight:400 800}
@font-face{font-family:'Baloo 2';src:url(data:font/woff2;base64,${baloo.base64}) format('woff2');font-weight:400 800}`

// ── O caderno acompanha a aula real ──────────────────────────────────────────
for (const page of pages) {
  if (!page.secao) continue
  const aulaIndex = minhaPecaAulas.findIndex((a) => a.slug === page.aula)
  const aula = minhaPecaAulas[aulaIndex]
  if (!aula) throw new Error(`${page.id}: aula desconhecida (${page.aula})`)
  const m = page.kicker.match(/^Aula (\d) · Parte (\d+) · /)
  if (!m) throw new Error(`Kicker sem aula e parte: ${page.id}`)
  if (Number(m[1]) !== aulaIndex + 1) throw new Error(`${page.id}: o kicker diz outra aula.`)
  const parte = aula.trechos.findIndex((t) => t.key === page.secao) + 1
  if (parte !== Number(m[2]))
    throw new Error(`${page.id}: a seção ${page.secao} é a Parte ${parte} da aula, não a ${m[2]}.`)
  for (const item of page.items) {
    if (item.kind !== 'delivery') continue
    const entregaDaAula = aula.trechos.find((t) => t.kind === 'model' || t.kind === 'delivery')
    if (page.secao !== entregaDaAula?.key)
      throw new Error(`${page.id}: o envio fica na parte de entrega (${entregaDaAula?.key}).`)
    const fim =
      aulaIndex === 0
        ? '<b>Modelo enviado!</b>, clique em <b>Concluir aula</b>'
        : '<b>Projeto enviado!</b>, clique em <b>Próxima parte</b>'
    if (!(item.text ?? '').includes(fim)) throw new Error(`${page.id}: o envio sai por ${fim}.`)
  }
}

// ── O foguete, de frente, a partir do modelo do Molda ────────────────────────
const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
type Forma = { svg: string; minX: number; maxX: number; minY: number; maxY: number }
/** As peças vistas de frente (x para a direita, y para cima), com a cor da paleta de cada uma. */
function pecasDeFrente(): Forma[] {
  const doc = moldaDaPeca()
  const paleta = resolvePaletteColors(doc)
  const formas: Forma[] = []
  for (const node of doc.nodes) {
    if (node.kind !== 'mesh' || node.transform.kind !== 'trs') continue
    const geometria = doc.geometries.find((g) => g.id === node.geometryId)
    const material = doc.materials.find((mt) => mt.id === node.materialId)
    if (!geometria || !material || material.baseColor.kind !== 'palette') continue
    const cor = paleta[material.baseColor.index] ?? '#999999'
    const [tx, ty] = node.transform.translation
    const [sx, sy] = node.transform.scale
    const virada = node.transform.rotation[1] === 1
    const x0 = tx - sx
    const x1 = tx + sx
    const y0 = ty - sy
    const y1 = ty + sy
    const traco = 'stroke="#13213d" stroke-width="0.05" stroke-linejoin="round"'
    // y para cima: a coordenada do SVG é -y.
    const p = (x: number, y: number) => `${x.toFixed(3)},${(-y).toFixed(3)}`
    let svg = ''
    if (geometria.kind === 'cylinder')
      svg = `<rect x="${x0}" y="${-y1}" width="${x1 - x0}" height="${y1 - y0}" rx="${(sx * 0.18).toFixed(3)}" fill="${cor}" ${traco}/>`
    else if (geometria.kind === 'cone')
      svg = `<polygon points="${p(x0, y0)} ${p(x1, y0)} ${p(tx, y1)}" fill="${cor}" ${traco}/>`
    else if (geometria.kind === 'sphere')
      svg = `<circle cx="${tx}" cy="${-ty}" r="${sx}" fill="${cor}" ${traco}/>`
    else if (geometria.kind === 'wedge')
      svg = virada
        ? `<polygon points="${p(x1, y1)} ${p(x1, y0)} ${p(x0, y0)}" fill="${cor}" ${traco}/>`
        : `<polygon points="${p(x0, y1)} ${p(x0, y0)} ${p(x1, y0)}" fill="${cor}" ${traco}/>`
    else throw new Error(`Forma que o desenho do caderno não sabe: ${geometria.kind}`)
    formas.push({ svg, minX: x0, maxX: x1, minY: y0, maxY: y1 })
  }
  // A bola (a janela) fica na frente do corpo: desenhada por último.
  return formas.sort(
    (a, b) => Number(a.svg.startsWith('<circle')) - Number(b.svg.startsWith('<circle')),
  )
}
const PECAS = pecasDeFrente()
const LIMITES = {
  minX: Math.min(...PECAS.map((f) => f.minX)),
  maxX: Math.max(...PECAS.map((f) => f.maxX)),
  minY: Math.min(...PECAS.map((f) => f.minY)),
  maxY: Math.max(...PECAS.map((f) => f.maxY)),
}
/** O foguete com o pé em (x, y) e a altura dada, em coordenadas do SVG de fora. */
function foguete(x: number, y: number, altura: number): string {
  const escala = altura / (LIMITES.maxY - LIMITES.minY)
  const cx = (LIMITES.minX + LIMITES.maxX) / 2
  return `<g transform="translate(${x} ${y}) scale(${escala}) translate(${-cx} ${LIMITES.minY})">${PECAS.map((f) => f.svg).join('')}</g>`
}
const CEU = '#7dd3fc'
/** A cena do Molda: o foguete no meio da oficina, com a grade do chão. */
function cenaDoMolda(largura: number, altura: number): string {
  const grade = Array.from({ length: 9 }, (_, i) => {
    const gx = (largura / 8) * i
    return `<line x1="${gx}" y1="${altura * 0.78}" x2="${largura / 2 + (gx - largura / 2) * 1.6}" y2="${altura}" stroke="#ffffff" stroke-opacity=".18"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}"><rect width="${largura}" height="${altura}" fill="#13213d"/><rect y="${altura * 0.78}" width="${largura}" height="${altura * 0.22}" fill="#1f3358"/>${grade}${foguete(largura / 2, altura * 0.82, altura * 0.6)}</svg>`
}
/**
 * A cena do jogo, um pouco de cima: o chão verde, a base dourada e o foguete em cima dela, e o
 * herói (um boneco simples, só para dar a escala) perto do meio.
 */
function cenaDoJogo(largura: number, altura: number): string {
  const chaoY = altura * 0.42
  const baseX = largura * (0.5 + BASE.x / 24)
  const baseY = altura * (0.62 + BASE.z / 40)
  const baseL = largura * (BASE.lado / 22)
  const heroiX = largura * 0.42
  const heroiY = altura * 0.84
  const heroi = `<g transform="translate(${heroiX} ${heroiY})"><ellipse cx="0" cy="0" rx="${altura * 0.06}" ry="${altura * 0.018}" fill="#000" fill-opacity=".15"/><rect x="${-altura * 0.035}" y="${-altura * 0.2}" width="${altura * 0.07}" height="${altura * 0.13}" rx="${altura * 0.02}" fill="#8b5cf6" stroke="#13213d" stroke-width="2"/><circle cx="0" cy="${-altura * 0.25}" r="${altura * 0.05}" fill="#fcd9b6" stroke="#13213d" stroke-width="2"/><rect x="${-altura * 0.032}" y="${-altura * 0.07}" width="${altura * 0.024}" height="${altura * 0.06}" fill="#13213d"/><rect x="${altura * 0.008}" y="${-altura * 0.07}" width="${altura * 0.024}" height="${altura * 0.06}" fill="#13213d"/></g>`
  const placa = `<polygon points="${baseX - baseL / 2},${baseY} ${baseX},${baseY - baseL * 0.22} ${baseX + baseL / 2},${baseY} ${baseX},${baseY + baseL * 0.22}" fill="#fbbf24" stroke="#b07a00" stroke-width="2"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}"><rect width="${largura}" height="${altura}" fill="${CEU}"/><polygon points="0,${altura} ${largura * 0.12},${chaoY} ${largura * 0.88},${chaoY} ${largura},${altura}" fill="#4ade80"/>${placa}${foguete(baseX, baseY, altura * 0.42 * (TAMANHO_DA_PECA / 2))}${heroi}</svg>`
}
const CENAS: Record<Cena, string> = {
  foguete: svgUrl(cenaDoMolda(480, 300)),
  jogo: svgUrl(cenaDoJogo(480, 300)),
}
const MINIATURAS: Record<Cena, string> = {
  foguete: svgUrl(cenaDoMolda(200, 200)),
  jogo: svgUrl(cenaDoJogo(200, 200)),
}

/** A capa: a oficina à noite, com as formas do Molda soltas e o foguete montado. */
function arteDaCapa(): string {
  const largura = 1300
  const altura = 1130
  const estrelinhas = Array.from({ length: 70 }, (_, i) => {
    const sx = (i * 397) % largura
    const sy = (i * 173) % 900
    return `<circle cx="${sx}" cy="${sy}" r="${1 + (i % 3)}" fill="#ffffff" fill-opacity="${0.25 + (i % 4) * 0.12}"/>`
  }).join('')
  const traco = 'stroke="#ffffff" stroke-width="5" stroke-linejoin="round"'
  const formas = `<g opacity=".9"><rect x="150" y="300" width="150" height="150" rx="10" fill="#ff8135" ${traco} transform="rotate(-12 225 375)"/><circle cx="300" cy="620" r="78" fill="#249ca3" ${traco}/><polygon points="980,250 1100,250 1100,370" fill="#fff609" ${traco}/><polygon points="1050,560 1150,560 1100,450" fill="#ff93c4" ${traco}/></g>`
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}"><defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1530"/><stop offset="1" stop-color="#1b4d6b"/></linearGradient></defs><rect width="${largura}" height="${altura}" fill="url(#ceu)"/>${estrelinhas}${formas}<ellipse cx="650" cy="${altura * 0.62}" rx="260" ry="40" fill="#fbbf24" fill-opacity=".85"/>${foguete(650, altura * 0.62, 560)}</svg>`,
  )
}

// ── O esquema dos encaixes ───────────────────────────────────────────────────
const B = criarBlocos([...FRAME_BLOCKS, ...VALUE_BLOCKS, ...gameThreeDBlocks])
const corDoInicio = () => B.cor('sz_frame_start')
const corDosEventos = () => B.cor('sz_frame_events')
const destaque = (html: string) =>
  html.replace('class="bk-campo"', 'class="bk-campo bk-campo--destaque"')
const drawings: Record<string, { area: string; corpo: () => string }> = {
  colocar: {
    area: 'Ao iniciar',
    corpo: () =>
      B.area(
        'Ao iniciar',
        B.pronto('Os blocos que criam a cena, o chão e a base dourada', corDoInicio()) +
          B.bloco(
            'sz_g3d_create_model_file',
            `Criar o objeto ${destaque(B.campo(OBJETO_PECA))} com o modelo ${destaque(B.campo(VAGA_PECA, { lista: true }))} na cena ${B.campo('cena', { lista: true })} tamanho ${B.numero(String(TAMANHO_DA_PECA))}`,
          ) +
          B.bloco(
            'sz_g3d_set_position',
            `Colocar o objeto ${B.campo(OBJETO_PECA, { lista: true })} em x ${B.numero(String(LUGAR_DA_PECA.x))} y ${B.numero(String(LUGAR_DA_PECA.y))} z ${B.numero(String(LUGAR_DA_PECA.z))}`,
          ) +
          B.pronto('Os blocos que criam o herói e mostram a cena', corDoInicio()),
      ),
  },
  gravidade: {
    area: 'Enquanto estiver rodando',
    corpo: () =>
      B.area(
        'Enquanto estiver rodando',
        B.comBoca(
          'sz_g3d_animate',
          `A cada quadro da cena ${B.campo('cena', { lista: true })}`,
          B.pronto('Os blocos que fazem o herói andar e cair até o chão', B.cor('sz_g3d_animate')) +
            B.bloco(
              'sz_g3d_apply_gravity',
              `Mover ${destaque(B.campo(OBJETO_PECA, { lista: true }))} com gravidade (chão: ${destaque(B.campo('base', { lista: true }))})`,
            ),
        ),
      ),
  },
  extra: {
    area: 'Quando acontecer',
    corpo: () =>
      B.area(
        'Quando acontecer',
        B.pronto('O pulo com o Espaço', corDosEventos()) +
          B.comBoca(
            'sz_g3d_on_touch',
            `Quando ${B.campo('heroi', { lista: true })} encostar em ${B.campo(OBJETO_PECA, { lista: true })}`,
            B.bloco(
              'sz_g3d_hud_text',
              `Escrever na tela ${B.campo('↖ em cima, à esquerda', { lista: true })}: ${B.texto('sz_val_text', ACHEI)}`,
            ),
          ),
      ),
  },
}
function drawing(item: Item): string {
  const d = drawings[item.name ?? '']
  if (!d) throw new Error(`Esquema desconhecido: ${item.name}`)
  return B.esquema(item.title ?? '', d.area, d.corpo())
}

// ── As peças da página ───────────────────────────────────────────────────────
function boxStyle(item: Item): { tom: 'azul' | 'amarelo' | 'lilas' | 'verde'; icone: string } {
  const titulo = item.title ?? ''
  if (/^Se não funcionar/.test(titulo)) return { tom: 'azul', icone: 'ajuda' }
  if (/\?$/.test(titulo)) return { tom: 'azul', icone: 'mensagem' }
  if (item.tone === 'experience') return { tom: 'amarelo', icone: 'controle' }
  if (item.tone === 'test') return { tom: 'verde', icone: 'olho' }
  return { tom: 'azul', icone: 'livro' }
}
function indexCards(item: Item): string {
  const aulas = (item.days ?? [])
    .map(
      (d) =>
        `<div class="indice-dia"><div class="indice-dia-texto"><div class="kicker">${d.kicker}</div><h3>${d.title}</h3><p>${d.text}</p><p class="indice-paginas">${d.pages}</p></div><img class="indice-desenho" src="${MINIATURAS[d.scene]}" alt="${conteudo.cenas[d.scene]}"></div>`,
    )
    .join('')
  return `<h3 class="titulo-secao">${item.title ?? ''}</h3><p class="texto">${item.text ?? ''}</p><div class="indice-dias">${aulas}</div>`
}
function views(item: Item): string {
  if (!item.images?.length) throw new Error('Item views sem imagens.')
  const figuras = item.images
    .map(
      (v) =>
        `<figure class="vista"><img class="vista-img" src="${CENAS[v.scene]}" alt="${conteudo.cenas[v.scene]}"><figcaption>${v.caption}</figcaption></figure>`,
    )
    .join(`<span class="vista-seta">${icone('setas', 'vista-seta-icone')}</span>`)
  return `<div class="vistas">${figuras}</div>`
}
function renderItem(item: Item): string {
  if (item.kind === 'index') return indexCards(item)
  if (item.kind === 'views') return views(item)
  if (item.kind === 'drawing') return drawing(item)
  const text = item.text ?? ''
  if (item.kind === 'text') return `<div class="texto">${paragrafos(text)}</div>`
  if (item.kind === 'note') return nota(text)
  if (item.kind === 'step') {
    const match = item.title?.match(/^(\d+)\.\s*(.*)$/)
    return match ? passo(match[1] ?? '', match[2] ?? '', text) : secao(item.title ?? '', text)
  }
  if (item.kind === 'delivery') return entrega(item.title ?? '', text)
  if (item.kind === 'box') return caixa({ ...boxStyle(item), titulo: item.title, html: text })
  throw new Error(`Item desconhecido no caderno: ${item.kind}`)
}
const tema = (page: Pagina) => (page.aula === 'aula-2' ? 'tema-azul' : '')

// ── As folhas ────────────────────────────────────────────────────────────────
const montadas = pages.map((page) => {
  const body = page.items.map(renderItem).join('')
  const topo =
    page.id === 'p1'
      ? `<div class="abertura"><div class="kicker">${page.kicker}</div><h2>${page.title}</h2><p>${page.subtitle}</p></div>`
      : cabecalho({
          cena: CENAS[page.scene ?? 'foguete'],
          alt: conteudo.cenas[page.scene ?? 'foguete'],
          kicker: page.kicker,
          titulo: page.title,
          resumo: page.subtitle,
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
const withPages = (text: string) =>
  text.replace(/\{\{pagina:([a-z0-9-]+)\}\}/g, (_, id: string) => String(pageNumber(id)))
const total = montadas.length + 1
const cover = capaHtml({
  arte: arteDaCapa(),
  iconeSelo: 'mapa',
  ...conteudo.capa,
  tema: 'capa--peca',
})
const body = montadas
  .map((sheet, index) => withPages(sheet.html(`${index + 2} / ${total}`)))
  .join('\n')
// Cores do curso: o vermelho da ponta do foguete nos destaques da Aula 1, o azul do céu do jogo na
// Aula 2 e a oficina noturna da capa nos títulos e no card do envio.
const cursoCss = `
body { --fundo: #fbfaf4; --tinta: #13213d; --texto: #3d4658; --destaque: #c4321f; --destaque-claro: #fde4df; --caminho: #2d5fc4;
  --entrega-fundo: #13213d; --entrega-borda: #13213d; --entrega-texto: #ffffff; --entrega-rotulo: #fbbf24; --entrega-forte: #fbbf24; }
.capa--peca { --capa-painel: #13213d; --capa-painel-fundo: linear-gradient(#1b4d6b, #0b1530); --capa-amarelo: #fbbf24; --capa-frase: #cfe4f5; --selo-fundo: #c4321f; --selo-topo: 608px; --selo-altura: 62px; --selo-largura: 534px; --selo-letra: 27px; --titulo-topo: 692px; --frase-largura: 520px; }
.capa--peca .capa-titulo span { font-size: 74px; }
.abertura { margin-bottom: 4mm; }
.abertura h2 { font-size: 28pt; margin: 1mm 0 1mm; }
.abertura p { font-size: 13pt; font-weight: 800; color: var(--tinta); }
.texto p { font-size: 11pt; font-weight: 600; line-height: 1.5; }
.titulo-secao { display: flex; align-items: center; gap: 2.4mm; }
.vistas { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 2mm; align-items: center; }
.vista { margin: 0; background: #fff; border: 1px solid #e6e2d4; border-radius: 16px; padding: 2.6mm; }
.vista-img { display: block; width: 100%; height: 34mm; object-fit: cover; border-radius: 10px; }
.vista figcaption { font-size: 9.8pt; font-weight: 800; color: var(--tinta); text-align: center; margin-top: 1.6mm; }
.vista-seta { color: var(--destaque); }
.vista-seta-icone { width: 6mm; height: 6mm; }
.indice-dias { display: grid; gap: 3mm; }
.indice-dia { display: flex; align-items: center; gap: 4mm; border-radius: 14px; padding: 3.4mm 5mm; border: 1px solid #f3c9c1; background: #fdece8; }
.indice-dia-texto { flex: 1; }
.indice-dia h3 { font-size: 14pt; margin: 1mm 0 1.2mm; }
.indice-dia p { font-size: 10.2pt; font-weight: 600; line-height: 1.4; }
.indice-dia .indice-paginas { margin-top: 1.6mm; font-weight: 800; color: var(--destaque); }
.indice-desenho { width: 24mm; height: 24mm; flex: none; border-radius: 12px; object-fit: cover; }
.bk-campo--destaque { box-shadow: 0 0 0 2.5px #ffd23f; }
/* O bloco que cria a peça é largo: o esquema fica um pouco menor, para o bloco caber numa linha. */
.esquema-painel > * { zoom: .86; }
.cabecalho-cena { position: relative; overflow: hidden; background: #13213d; }
.cabecalho-cena img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
[data-id="p1"] .content { gap: 3mm; }
`
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Passo a passo do projeto - ${conteudo.curso}</title><style>${cssDoCaderno(fontes)}\n${cursoCss}</style></head><body>${cover}${body}</body></html>`
if (html.includes('{{')) throw new Error('Campo do caderno sem preencher.')
const pasta = 'tmp/pdfs/minha-primeira-peca'
const out = resolve(root, pasta)
mkdirSync(out, { recursive: true })
writeFileSync(resolve(out, 'caderno.html'), html)
writeFileSync(
  resolve(out, 'cores-estudio.json'),
  JSON.stringify(Object.fromEntries(B.usadas), null, 2),
)
console.log(`${total} páginas preparadas em ${pasta}/caderno.html`)
