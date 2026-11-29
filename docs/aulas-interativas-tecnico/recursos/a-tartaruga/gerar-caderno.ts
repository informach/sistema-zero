/**
 * Passo a passo do projeto de "A Tartaruga" (extra do Construtor), na receita do caderno visual
 * (`../caderno-visual/README.md`), no molde do gerador de "Meu primeiro desenho no Pinta".
 *
 * Todo texto que a criança lê mora em `caderno-conteudo.json`: aqui ficam só a composição, os
 * desenhos e o quadro "blocos e Python". Este curso não tem ilustração própria: a arte da capa e
 * as cenas dos cabeçalhos são os desenhos da própria tartaruga, calculados aqui com a mesma
 * geometria do Turtle (andar, virar, ponto e círculo) a partir dos `main.py` das aulas
 * (`qa/tartaruga-projeto.ts`). O quadro "blocos e Python" sai do mesmo `main.py`, linha por
 * linha, com os nomes dos blocos do catálogo Python do Estúdio.
 *
 * O caderno acompanha a aula real (`qa/tartaruga-conteudo.ts`): cada folha de parte diz a aula e a
 * seção, e o gerador confere que o "Aula N · Parte M" do kicker é o dessa seção e que cada envio
 * fecha como a parte de entrega da aula fecha (Concluir aula na Aula 1, Próxima parte na Aula 2).
 *
 * Gerar e conferir: `bun gerar-caderno.ts` e depois `node renderizar-caderno.mjs`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { FONTE as baloo } from '../../../../packages/studio/src/official-extensions/gameUiFonts/baloo2'
import { FONTE as nunito } from '../../../../packages/studio/src/official-extensions/gameUiFonts/nunito'
import { orderPythonAuthoringCodecs } from '../../../../packages/studio/src/python/blocks/authoring'
import { describePythonCatalog } from '../../../../packages/studio/src/python/blocks/selection'
import { PYTHON_TURTLE_CODECS } from '../../../../packages/studio/src/python/extensions/turtle/catalog'
import { tartarugaAulas } from '../../qa/tartaruga-conteudo'
import { ESTRELA_GABARITO, ESTRELA_INICIO, SPINNER_GABARITO } from '../../qa/tartaruga-projeto'
import {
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
  secao,
} from '../caderno-visual/visual'

type Cena = 'estrela5' | 'estrela7' | 'spinner'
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
  const aulaIndex = tartarugaAulas.findIndex((a) => a.slug === page.aula)
  const aula = tartarugaAulas[aulaIndex]
  if (!aula) throw new Error(`${page.id}: aula desconhecida (${page.aula})`)
  const m = page.kicker.match(/^Aula (\d) · Parte (\d+) · /)
  if (!m) throw new Error(`Kicker sem aula e parte: ${page.id}`)
  if (Number(m[1]) !== aulaIndex + 1) throw new Error(`${page.id}: o kicker diz outra aula.`)
  const parte = aula.trechos.findIndex((t) => t.key === page.secao) + 1
  if (parte !== Number(m[2]))
    throw new Error(`${page.id}: a seção ${page.secao} é a Parte ${parte} da aula, não a ${m[2]}.`)
  for (const item of page.items) {
    if (item.kind !== 'delivery') continue
    const entregaDaAula = aula.trechos.find((t) => t.kind === 'delivery')
    if (page.secao !== entregaDaAula?.key)
      throw new Error(`${page.id}: o envio fica na parte de entrega (${entregaDaAula?.key}).`)
    const saida = aulaIndex === 0 ? 'Concluir aula' : 'Próxima parte'
    if (!(item.text ?? '').includes(`<b>Projeto enviado!</b>, clique em <b>${saida}</b>`))
      throw new Error(`${page.id}: o envio da ${page.aula} sai por ${saida}.`)
  }
}

// ── Os desenhos da tartaruga ─────────────────────────────────────────────────
type Traco =
  | { tipo: 'linha'; pontos: [number, number][] }
  | { tipo: 'ponto'; x: number; y: number; r: number }
  | { tipo: 'circulo'; cx: number; cy: number; r: number }
/**
 * O desenho de um `main.py` das aulas, com a geometria do Turtle (y para cima, 0 grau para a
 * direita). Só os comandos que as aulas usam; um comando desconhecido para o gerador.
 */
function desenhar(fonte: string): { tracos: Traco[]; cor: string; espessura: number } {
  const config: Record<string, number | string> = {}
  for (const m of fonte.matchAll(/^([A-Z]+) = (.+)$/gm))
    config[m[1]!] = m[2]!.startsWith('"') ? m[2]!.slice(1, -1) : Number(m[2])
  const valor = (expr: string): number => {
    const e = expr.trim()
    if (/^\d+$/.test(e)) return Number(e)
    if (e in config) return Number(config[e])
    const conta = e.match(/^(\S+) - (\S+) \/ (\S+)$/)
    if (conta) return valor(conta[1]!) - valor(conta[2]!) / valor(conta[3]!)
    const divisao = e.match(/^(\S+) \/ (\S+)$/)
    if (divisao) return valor(divisao[1]!) / valor(divisao[2]!)
    throw new Error(`Conta que o desenho do caderno não sabe: ${e}`)
  }
  const funcoes = new Map<string, string[]>()
  const linhas = fonte.split('\n')
  for (let i = 0; i < linhas.length; i++) {
    const def = linhas[i]!.match(/^def (\w+)\(\):$/)
    if (!def) continue
    const corpo: string[] = []
    while (linhas[i + 1]?.startsWith('    ')) corpo.push(linhas[++i]!.trim())
    funcoes.set(def[1]!, corpo)
  }
  let x = 0,
    y = 0,
    h = 0,
    espessura = 2
  const tracos: Traco[] = []
  let atual: [number, number][] = [[0, 0]]
  const fechar = () => {
    if (atual.length > 1) tracos.push({ tipo: 'linha', pontos: atual })
    atual = [[x, y]]
  }
  const rodar = (comando: string) => {
    const m = comando.match(/^t\.(\w+)\((.*)\)$/)
    const chamada = comando.match(/^(\w+)\(\)$/)
    if (chamada && funcoes.has(chamada[1]!)) {
      for (const c of funcoes.get(chamada[1]!)!) rodar(c)
      return
    }
    if (!m) throw new Error(`Comando que o desenho do caderno não sabe: ${comando}`)
    const [, nome, arg = ''] = m
    if (nome === 'forward' || nome === 'back') {
      const d = valor(arg) * (nome === 'back' ? -1 : 1)
      x += d * Math.cos((h * Math.PI) / 180)
      y += d * Math.sin((h * Math.PI) / 180)
      atual.push([x, y])
    } else if (nome === 'right') h -= valor(arg)
    else if (nome === 'left') h += valor(arg)
    else if (nome === 'dot') tracos.push({ tipo: 'ponto', x, y, r: valor(arg) / 2 })
    else if (nome === 'circle') {
      // O círculo do Turtle começa onde a tartaruga está, com o centro à esquerda dela.
      const r = valor(arg)
      tracos.push({
        tipo: 'circulo',
        cx: x - r * Math.sin((h * Math.PI) / 180),
        cy: y + r * Math.cos((h * Math.PI) / 180),
        r,
      })
    } else if (nome === 'pensize') espessura = valor(arg)
    else if (nome === 'color') {
      // a cor vem de COR
    } else throw new Error(`Comando que o desenho do caderno não sabe: ${comando}`)
  }
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i]!
    if (/^(#|import |[A-Z]+ = |def |\s|t = turtle|turtle\.done|$)/.test(linha)) continue
    const repetir = linha.match(/^for _ in range\((\w+)\):$/)
    if (repetir) {
      const corpo: string[] = []
      while (linhas[i + 1]?.startsWith('    ')) corpo.push(linhas[++i]!.trim())
      for (let n = 0; n < valor(repetir[1]!); n++) for (const c of corpo) rodar(c)
      continue
    }
    rodar(linha)
  }
  fechar()
  return { tracos, cor: String(config.COR ?? 'black'), espessura }
}

const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
const CORES: Record<string, string> = {
  gold: '#f5c518',
  deeppink: '#ff1493',
  deepskyblue: '#00bfff',
}
/** O desenho em SVG, centrado num quadro de largura × altura, com a tartaruga no fim. */
function svgDoDesenho(
  fonte: string,
  largura: number,
  altura: number,
  opcoes: { fundo?: string; escala?: number; dy?: number } = {},
): string {
  const { tracos, cor, espessura } = desenhar(fonte)
  const pts = tracos.flatMap((t) =>
    t.tipo === 'linha'
      ? t.pontos
      : t.tipo === 'ponto'
        ? [[t.x, t.y] as [number, number]]
        : [
            [t.cx - t.r, t.cy - t.r] as [number, number],
            [t.cx + t.r, t.cy + t.r] as [number, number],
          ],
  )
  const minX = Math.min(...pts.map((p) => p[0])) - 20
  const maxX = Math.max(...pts.map((p) => p[0])) + 20
  const minY = Math.min(...pts.map((p) => p[1])) - 20
  const maxY = Math.max(...pts.map((p) => p[1])) + 20
  const escala = (opcoes.escala ?? 0.82) * Math.min(largura / (maxX - minX), altura / (maxY - minY))
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const px = (x: number) => (largura / 2 + (x - cx) * escala).toFixed(1)
  const py = (y: number) => (altura / 2 + (opcoes.dy ?? 0) - (y - cy) * escala).toFixed(1)
  const tinta = CORES[cor] ?? cor
  const corpo = tracos
    .map((t) =>
      t.tipo === 'linha'
        ? `<polyline points="${t.pontos.map(([x, y]) => `${px(x)},${py(y)}`).join(' ')}" fill="none" stroke="${tinta}" stroke-width="${(espessura * escala * 1.6).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/>`
        : t.tipo === 'ponto'
          ? `<circle cx="${px(t.x)}" cy="${py(t.y)}" r="${(t.r * escala).toFixed(1)}" fill="${tinta}"/>`
          : `<circle cx="${px(t.cx)}" cy="${py(t.cy)}" r="${(t.r * escala).toFixed(1)}" fill="none" stroke="${tinta}" stroke-width="${(espessura * escala * 1.6).toFixed(1)}"/>`,
    )
    .join('')
  const fundo = opcoes.fundo ?? '#13213d'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}"><rect width="${largura}" height="${altura}" fill="${fundo}"/>${corpo}</svg>`
}
const FONTES: Record<Cena, string> = {
  estrela5: ESTRELA_INICIO,
  estrela7: ESTRELA_GABARITO,
  spinner: SPINNER_GABARITO,
}
const CENAS: Record<Cena, string> = Object.fromEntries(
  Object.entries(FONTES).map(([cena, fonte]) => [cena, svgUrl(svgDoDesenho(fonte, 480, 300))]),
) as Record<Cena, string>
const MINIATURAS: Record<Cena, string> = Object.fromEntries(
  Object.entries(FONTES).map(([cena, fonte]) => [cena, svgUrl(svgDoDesenho(fonte, 200, 200))]),
) as Record<Cena, string>

/** A capa: os três desenhos da tartaruga no céu escuro, na metade de cima. */
function arteDaCapa(): string {
  const largura = 1300
  const altura = 1130
  const parte = (fonte: string, x: number, y: number, tamanho: number) => {
    const svg = svgDoDesenho(fonte, tamanho, tamanho, { fundo: 'none' })
    return `<g transform="translate(${x} ${y})">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`
  }
  const estrelinhas = Array.from({ length: 70 }, (_, i) => {
    const sx = (i * 397) % largura
    const sy = (i * 173) % 900
    return `<circle cx="${sx}" cy="${sy}" r="${1 + (i % 3)}" fill="#ffffff" fill-opacity="${0.25 + (i % 4) * 0.12}"/>`
  }).join('')
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}"><defs><linearGradient id="ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1530"/><stop offset="1" stop-color="#1b4d6b"/></linearGradient></defs><rect width="${largura}" height="${altura}" fill="url(#ceu)"/>${estrelinhas}${parte(SPINNER_GABARITO, 70, 170, 560)}${parte(ESTRELA_INICIO, 640, 90, 600)}${parte(ESTRELA_GABARITO, 520, 560, 330)}</svg>`,
  )
}

// ── O quadro "blocos e Python" ───────────────────────────────────────────────
const TITULOS = new Set(
  describePythonCatalog(
    orderPythonAuthoringCodecs(PYTHON_TURTLE_CODECS, [
      'turtle-compound-shapes',
      'project-missions-v1',
    ]),
  ).map((e) => e.title),
)
/** O nome do bloco de cada linha, com o título do catálogo do Estúdio (conferido). */
function blocoDaLinha(linha: string): string {
  const regras: [RegExp, string, (m: RegExpMatchArray) => string][] = [
    [/^import turtle$/, 'usar o módulo', () => 'usar o módulo turtle'],
    [
      /^t = turtle\.Turtle\(shape="(\w+)"\)$/,
      'nova tartaruga',
      (m) => `guardar t: nova tartaruga, forma ${m[1]}`,
    ],
    [/^([A-Z]+) = (.+)$/, 'guardar', (m) => `guardar ${m[1]} ${m[2]!.replaceAll('"', '')}`],
    [/^for _ in range\((\w+)\):$/, 'repetir', (m) => `repetir ${m[1]} vezes`],
    [
      /^t\.color\((\w+)\)$/,
      'cores da caneta e do preenchimento',
      (m) => `cores da caneta e do preenchimento ${m[1]}`,
    ],
    [/^t\.forward\((.+)\)$/, 'andar para frente', (m) => `andar para frente ${m[1]}`],
    [/^t\.back\((.+)\)$/, 'andar para trás', (m) => `andar para trás ${m[1]}`],
    [/^t\.right\((.+)\)$/, 'virar à direita', (m) => `virar à direita ${m[1]}`],
    [/^t\.left\((.+)\)$/, 'virar à esquerda', (m) => `virar à esquerda ${m[1]}`],
    [/^t\.dot\((.+)\)$/, 'desenhar ponto', (m) => `desenhar ponto ${m[1]}`],
    [/^t\.circle\((.+)\)$/, 'desenhar círculo', (m) => `desenhar círculo ${m[1]}`],
    [/^t\.pensize\((.+)\)$/, 'espessura da caneta', (m) => `espessura da caneta ${m[1]}`],
    [/^turtle\.done\(\)$/, 'manter a janela aberta', () => 'manter a janela aberta'],
    [/^def (\w+)\(\):$/, 'definir a função', (m) => `definir a função ${m[1]}`],
    [/^(\w+)\(\)$/, 'chamar', (m) => `chamar ${m[1]}`],
  ]
  for (const [re, titulo, texto] of regras) {
    const m = linha.trim().match(re)
    if (!m) continue
    if (!TITULOS.has(titulo)) throw new Error(`O bloco "${titulo}" mudou de nome no Estúdio.`)
    return texto(m).replaceAll('/', '÷')
  }
  throw new Error(`Linha sem bloco no quadro do caderno: ${linha}`)
}
const PROGRAMAS: Record<string, string> = {
  'estrela-inicio': ESTRELA_INICIO,
  'estrela-gabarito': ESTRELA_GABARITO,
  'spinner-gabarito': SPINNER_GABARITO,
}
const escapar = (texto: string) =>
  texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function programa(item: Item): string {
  const fonte = PROGRAMAS[item.name ?? '']
  if (!fonte) throw new Error(`Programa desconhecido: ${item.name}`)
  const linhas = fonte
    .trimEnd()
    .split('\n')
    .filter((l) => l.trim())
    .map((linha) => {
      const recuo = linha.match(/^ */)?.[0].length ?? 0
      if (linha.startsWith('# ')) return `<div class="ponte-area">${escapar(linha.slice(2))}</div>`
      return `<div class="ponte-linha" style="--recuo:${recuo / 4}"><span class="ponte-bloco">${escapar(blocoDaLinha(linha))}</span><code>${escapar(linha.trim())}</code></div>`
    })
    .join('')
  return `<div class="ponte"><h3 class="titulo-secao">${icone('lista', 'titulo-icone')}${item.title ?? ''}</h3><div class="ponte-topo"><span>Blocos</span><span>Python</span></div>${linhas}</div>`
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
  if (item.kind === 'program') return programa(item)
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
          cena: CENAS[page.scene ?? 'estrela5'],
          alt: conteudo.cenas[page.scene ?? 'estrela5'],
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
  tema: 'capa--tartaruga',
})
const body = montadas
  .map((sheet, index) => withPages(sheet.html(`${index + 2} / ${total}`)))
  .join('\n')
// Cores do curso: o dourado da estrela nos destaques da Aula 1, o azul do spinner na Aula 2 e o
// céu noturno da capa nos títulos e no card do envio.
const cursoCss = `
body { --fundo: #fbfaf4; --tinta: #13213d; --texto: #3d4658; --destaque: #b07a00; --destaque-claro: #fdf1d6; --caminho: #2d5fc4;
  --entrega-fundo: #13213d; --entrega-borda: #13213d; --entrega-texto: #ffffff; --entrega-rotulo: #f5c518; --entrega-forte: #f5c518; }
.capa--tartaruga { --capa-painel: #13213d; --capa-painel-fundo: linear-gradient(#1b4d6b, #0b1530); --capa-amarelo: #f5c518; --capa-frase: #cfe4f5; --selo-fundo: #b07a00; --selo-topo: 608px; --selo-altura: 62px; --selo-largura: 534px; --selo-letra: 27px; --titulo-topo: 692px; --frase-largura: 520px; }
.abertura { margin-bottom: 4mm; }
.abertura h2 { font-size: 28pt; margin: 1mm 0 1mm; }
.abertura p { font-size: 13pt; font-weight: 800; color: var(--tinta); }
.texto p { font-size: 11pt; font-weight: 600; line-height: 1.5; }
.titulo-icone { width: 5.4mm; height: 5.4mm; color: var(--destaque); flex: none; }
.titulo-secao { display: flex; align-items: center; gap: 2.4mm; }
.vistas { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 2mm; align-items: center; }
.vista { margin: 0; background: #fff; border: 1px solid #e6e2d4; border-radius: 16px; padding: 2.6mm; }
.vista-img { display: block; width: 100%; height: 34mm; object-fit: contain; background: #13213d; border-radius: 10px; }
.vista figcaption { font-size: 9.8pt; font-weight: 800; color: var(--tinta); text-align: center; margin-top: 1.6mm; }
.vista-seta { color: var(--destaque); }
.vista-seta-icone { width: 6mm; height: 6mm; }
.indice-dias { display: grid; gap: 3mm; }
.indice-dia { display: flex; align-items: center; gap: 4mm; border-radius: 14px; padding: 3.4mm 5mm; border: 1px solid #efdca8; background: #fdf4dc; }
.indice-dia-texto { flex: 1; }
.indice-dia h3 { font-size: 14pt; margin: 1mm 0 1.2mm; }
.indice-dia p { font-size: 10.2pt; font-weight: 600; line-height: 1.4; }
.indice-dia .indice-paginas { margin-top: 1.6mm; font-weight: 800; color: var(--destaque); }
.indice-desenho { width: 24mm; height: 24mm; flex: none; border-radius: 12px; }
/* O quadro "blocos e Python": o bloco e a linha dele, lado a lado. */
.ponte { background: #fff; border: 1px solid #e6e2d4; border-radius: 14px; padding: 3mm 4mm; display: flex; flex-direction: column; gap: 1mm; }
.ponte-topo { display: grid; grid-template-columns: 1fr 1fr; font-size: 8.6pt; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #8a94a6; margin: 1mm 0; }
.ponte-area { font-family: 'Baloo 2', Arial, sans-serif; font-weight: 800; font-size: 10.4pt; color: var(--tinta); margin-top: 1.4mm; }
.ponte-linha { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; align-items: center; }
.ponte-bloco { justify-self: start; margin-left: calc(var(--recuo) * 5mm); background: #e8eefc; color: #1d3a8a; border-radius: 7px; padding: .7mm 2.4mm; font-size: 9.4pt; font-weight: 800; }
.ponte-linha code { font-family: 'DejaVu Sans Mono', Consolas, monospace; font-size: 9pt; color: #13213d; white-space: pre; padding-left: calc(var(--recuo) * 5mm); }
.cabecalho-cena { position: relative; overflow: hidden; background: #13213d; }
.cabecalho-cena img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
[data-id="p1"] .content { gap: 3mm; }
`
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Passo a passo do projeto - ${conteudo.curso}</title><style>${cssDoCaderno(fontes)}\n${cursoCss}</style></head><body>${cover}${body}</body></html>`
if (html.includes('{{')) throw new Error('Campo do caderno sem preencher.')
const pasta = 'tmp/pdfs/a-tartaruga'
const out = resolve(root, pasta)
mkdirSync(out, { recursive: true })
writeFileSync(resolve(out, 'caderno.html'), html)
// Sem blocos do Estúdio JavaScript desenhados: o quadro "blocos e Python" não usa as cores dele.
writeFileSync(resolve(out, 'cores-estudio.json'), '{}\n')
console.log(`${total} páginas preparadas em ${pasta}/caderno.html`)
