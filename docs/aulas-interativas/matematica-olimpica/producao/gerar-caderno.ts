/** Usa a receita do repositório: capaHtml, cabeçalho, cards, passos e rodapé canônicos. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import {
  cabecalho,
  caixa,
  capaHtml,
  cssDoCaderno,
  entrega,
  icone,
  nota,
  passo,
  rodape,
  rotulo,
} from '../../../aulas-interativas-tecnico/recursos/caderno-visual/visual'

const root = resolve(import.meta.dir, '../../../..'),
  common = resolve(import.meta.dir, '..')
const catalog = JSON.parse(readFileSync(resolve(common, 'catalogo-cursos.json'), 'utf8'))
const books = JSON.parse(readFileSync(resolve(common, 'pesquisa/documentos-gerados.json'), 'utf8'))
const esc = (s: unknown) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const b64 = (name: string) =>
  readFileSync(resolve(common, 'assets/fontes', name)).toString('base64')
const fonts = `@font-face{font-family:Nunito;src:url(data:font/woff2;base64,${b64('Nunito.woff2')});font-weight:400 800}@font-face{font-family:'Baloo 2';src:url(data:font/woff2;base64,${b64('Baloo2.woff2')});font-weight:400 800}@font-face{font-family:Atkinson;src:url(data:font/woff2;base64,${b64('atkinson.woff2')});font-weight:400 800}@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${b64('bricolage.woff2')});font-weight:400 800}`
const colors: Record<string, string> = {
  faisca: '#a34a00',
  explorador: '#0b6b74',
  construtor: '#1b5cf3',
  inventor: '#7036a7',
  arquiteto: '#0b7a3e',
  visionario: '#a3271f',
  realizador: '#121a30',
  pais: '#0b6b74',
  professores: '#121a30',
}
const names: Record<string, [string, string]> = {
  faisca: ['DESCOBERTAS', 'MATEMÁTICAS'],
  explorador: ['DETETIVES', 'DA MATEMÁTICA'],
  construtor: ['CONSTRUINDO', 'SOLUÇÕES'],
  inventor: ['ESTRATÉGIAS', 'MATEMÁTICAS'],
  arquiteto: ['ARQUITETURA', 'DAS SOLUÇÕES'],
  visionario: ['MATEMÁTICA', 'PARA PENSAR LONGE'],
  realizador: ['RETOMAR', 'E AVANÇAR'],
  pais: ['APOIAR', 'A PREPARAÇÃO'],
  professores: ['ENSINAR', 'PARA OLIMPÍADAS'],
}
const outputs = []
for (const book of books) {
  const c = catalog.find((x: any) => x.band === book.course),
    out = resolve(
      root,
      c.pasta,
      book.book.includes('prova') || book.book === 'correcao-comentada' ? 'simulados' : 'materiais',
    )
  const path = resolve(out, book.book + '.conteudo.json'),
    data = JSON.parse(readFileSync(path, 'utf8')),
    band = data.band
  const family = ['faisca', 'explorador', 'construtor'].includes(c.band)
    ? 'infantil'
    : ['inventor', 'arquiteto', 'visionario'].includes(c.band)
      ? 'adolescente'
      : 'adulto'
  const heroPath = resolve(common, 'assets/capas', 'matematica-' + family + '.png')
  const hero = encodeURI(relative(out, heroPath).replaceAll('\\', '/'))
  let title = names[c.band]
  if (book.book === 'atividades') title = ['DESAFIOS', 'MATEMÁTICOS']
  if (book.book === 'resolucoes') title = ['RESOLUÇÕES', 'COMENTADAS']
  if (book.book === 'cadernos-de-prova') title = ['SIMULADOS', 'DE MATEMÁTICA']
  if (book.book === 'correcao-comentada') title = ['SIMULADOS', 'COMENTADOS']
  let cover = capaHtml({
    arte: hero,
    iconeSelo: 'livro',
    linha1: title[0],
    linha2: title[1],
    frase: esc(data.title),
    fraseBaixo: esc(data.subtitle),
    tema: 'capa--matematica',
    selo: book.book === 'apostila' ? 'Apostila do curso' : esc(data.booktype),
  })
  if (['realizador', 'pais', 'professores'].includes(c.band)) {
    const logoName = c.band === 'professores' ? 'escola' : 'familia'
    let logo = readFileSync(
      resolve(root, `packages/ui/assets/marca/sistema-zero-${logoName}-vertical-fundo-escuro.svg`),
      'utf8',
    )
    logo = logo
      .slice(logo.indexOf('<svg'))
      .replace('<svg', '<svg class="capa-logo"')
      .replaceAll(String.fromCharCode(0x2014), ':')
    cover = cover.replace(/<svg class="capa-logo"[\s\S]*?<\/svg>/, logo)
  }
  const css = `${cssDoCaderno(fonts)}
 body{--fundo:#fafbf7;--tinta:#20334b;--texto:#33485c;--destaque:${colors[c.band]};--destaque-claro:#eef4f5;--caminho:${colors[c.band]};--entrega-fundo:#e3f3ea;--entrega-borda:#bfe0cd;--entrega-texto:#164c3d;--entrega-rotulo:#087a54;--entrega-forte:#087a54;--capa-painel:${colors[c.band]};--capa-amarelo:#ffdc68;--capa-frase:#fff5d8;--selo-fundo:${colors[c.band]};--selo-topo:590px;--selo-altura:70px;--selo-largura:620px;--selo-letra:25px;--titulo-topo:692px;--frase-largura:650px}
 .capa-titulo span{font-size:76px}.capa-titulo em{font-size:64px}.capa-frase{top:860px;font-size:21px}.capa-frase-baixo{top:946px;padding:0 35px;font-size:17px}.capa-logo{top:990px;width:125px;max-height:112px}
 .page .content{flex:none;gap:14px}.item{flex:none;break-inside:avoid}.math-unit{display:flex;flex-direction:column;gap:14px}.math-figure{margin:0;padding:10px;background:white;border:1px solid #dfe6ee;border-radius:18px;box-shadow:0 4px 14px #1b2a4a10}.math-figure img{width:100%;object-fit:contain;display:block}.math-figure figcaption{font-size:13px;margin-top:6px;color:#536578}
 .cabecalho-cena{width:32%}.cabecalho-texto h2{font-size:22pt}.cabecalho-texto p{font-size:11pt}.cabecalho--simples{display:block;border:0;box-shadow:none;background:transparent;border-radius:0;min-height:0}.cabecalho--simples .cabecalho-texto{padding:6px 0 10px;border-top-width:4px}.cabecalho--simples .cabecalho-texto h2{font-size:28pt}
 .math-text p{font-size:11pt;line-height:1.42}.math-text .cartao-corpo{min-width:0}.math-text{padding:12px 16px}.math-text h3{font-size:13.5pt}.question-number{font-family:'Baloo 2',sans-serif;font-size:17pt}.opening-art{height:245px;width:100%;object-fit:cover;object-position:center 25%;border-radius:16px}.map-grid{display:grid;grid-template-columns:1fr;gap:14px}.map-card{border-radius:16px;padding:15px 18px;background:#e8f2fb;display:flex;gap:16px;align-items:center}.map-card:nth-child(2){background:#fff4dc}.map-card:nth-child(3){background:#f0eafd}.map-card svg{width:30px;height:30px;flex:none}.map-card h3{font-size:17pt}.map-card p{font-size:12pt;margin-top:4px}.opening .content{gap:20px}
 .band-faisca .math-text p,.band-faisca .entrega p,.band-faisca .passo p{font-size:18pt;line-height:1.4}.band-faisca .nota p,.band-faisca .map-card p{font-size:16pt;line-height:1.4}.band-faisca .cabecalho-texto h2{font-size:30pt}.band-faisca .math-figure{padding:14px}.band-faisca .kicker{font-size:11pt}.band-faisca .item{margin:0}.band-faisca .math-text{padding:18px}.band-explorador .math-text p{font-size:13pt;line-height:1.45}.band-construtor .math-text p{font-size:12pt;line-height:1.45}.band-inventor .math-text p,.band-arquiteto .math-text p,.band-visionario .math-text p{font-size:11.5pt;line-height:1.45}
 .adult{font-family:Atkinson,Arial,sans-serif}.adult h1,.adult h2,.adult h3,.adult .passo-numero{font-family:Bricolage,Arial,sans-serif}.adult .math-text p{font-size:11.5pt;line-height:1.45}.adult .cartao{border-radius:10px}.adult .capa-titulo span{font-size:76px}.adult .capa-titulo em{font-size:65px}.page-no{font-size:8.5pt}.page-no .brand{max-width:88%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media print{body{background:transparent}.page{margin:0;box-shadow:none}}
 `
  const pageHTML = []
  const opening = book.book === 'apostila'
  if (opening) {
    const startTitle =
      c.band === 'faisca'
        ? 'Vamos descobrir juntos'
        : ['pais', 'professores'].includes(c.band)
          ? 'Seu percurso nesta formação'
          : 'Seu percurso de matemática'
    const mapTexts =
      c.band === 'faisca'
        ? [
            ['olho', 'Veja a aula', 'Acompanhe as descobertas no vídeo.'],
            ['toque', 'Experimente', 'Mostre sua ideia no computador.'],
            ['certo', 'Relembre', 'Consulte as imagens quando quiser.'],
          ]
        : ['pais', 'professores'].includes(c.band)
          ? [
              ['filme', 'Compreender', 'Acompanhe as explicações e os exemplos nos vídeos.'],
              ['olho', 'Analisar', 'Examine os casos e as decisões de mediação.'],
              ['certo', 'Aplicar', 'Planeje uma ação e reveja com os critérios do curso.'],
            ]
          : [
              ['filme', 'Compreender', 'Acompanhe as ideias e os exemplos nos vídeos.'],
              ['toque', 'Praticar', 'Experimente no computador e avance pelas bibliotecas.'],
              ['certo', 'Relembrar', 'Consulte a apostila e aplique a ideia em outro problema.'],
            ]
    pageHTML.push(
      `<section class="page opening" data-id="abertura"><div class="inner"><div class="cabecalho cabecalho--simples"><div class="cabecalho-texto"><div class="kicker">ANTES DE COMEÇAR</div><h2>${startTitle}</h2></div></div><div class="content"><img class="opening-art" src="${hero}" alt="Personagens oficiais investigando relações matemáticas"><div class="map-grid">${mapTexts.map(([icon, t, p]) => `<div class="map-card">${icone(icon)}<div><h3>${t}</h3><p>${p}</p></div></div>`).join('')}</div>${nota(c.band === 'faisca' ? 'Você pode ouvir, apontar, montar e desenhar.' : 'Consulte quando precisar. Faça pausas e retome os fundamentos necessários.')}</div></div>${rodape(esc(c.nome), '', 'Apostila do curso')}</section>`,
    )
  }
  for (const [i, p] of data.pages.entries()) {
    const simple = band === 'faisca' || ['realizador', 'pais', 'professores'].includes(c.band)
    const header = simple
      ? `<div class="cabecalho cabecalho--simples"><div class="cabecalho-texto"><div class="kicker">${esc(p.kicker || data.booktype)}</div><h2>${esc(p.title)}</h2></div></div>`
      : cabecalho({
          cena: hero,
          alt: 'Cena do curso de matemática',
          kicker: esc(p.kicker || data.booktype),
          titulo: esc(p.title),
          resumo: esc(c.nome + ' · ' + c.idade),
        })
    const rendered = p.blocks.map((block: any, j: number) => {
      if (block.type === 'image') {
        const src = encodeURI(relative(out, resolve(root, block.path)).replaceAll('\\', '/'))
        return `<figure class="item math-figure" data-block="${j}" data-type="image" data-path="${esc(block.path)}"><img src="${src}" alt="${esc(block.alt || 'Ilustração matemática')}" style="height:${Math.min(block.height, band === 'faisca' ? 340 : 285)}pt"></figure>`
      }
      const text = String(block.text),
        html = esc(text).replaceAll('\n', '<br/>')
      let content: string
      if (
        text.startsWith('Confira o raciocínio:') ||
        text.startsWith('Referência:') ||
        text.startsWith('Alternativa ')
      )
        content = caixa({
          tom: 'verde',
          icone: 'certo',
          titulo: 'Confira o raciocínio',
          html: html.replace(/^Confira o raciocínio: |^Referência: /, ''),
        })
      else if (
        text.includes('Sua representação e sua solução:') ||
        text.includes('Sua justificativa:')
      )
        content = passo(
          '→',
          'Seu registro',
          html.replace('Sua representação e sua solução:', '').replace('Sua justificativa:', ''),
        )
      else if (p.title === 'Sua vez de descobrir' || p.kicker?.includes('Questões'))
        content = caixa({ tom: 'amarelo', icone: 'toque', html })
      else if (j === p.blocks.length - 1 && text.length < 170)
        content = entrega(band === 'faisca' ? 'Mostre sua ideia' : 'Para conferir', html)
      else content = caixa({ tom: 'azul', icone: 'livro', html })
      return `<div class="item math-text" data-block="${j}" data-type="text" data-text="${esc(text)}">${content}</div>`
    })
    const beginsUnit = (block: any) => block.role === 'unit-start'
    let items: string
    if (p.blocks.some(beginsUnit)) {
      const groups: string[][] = []
      let group: string[] = []
      p.blocks.forEach((block: any, j: number) => {
        if (beginsUnit(block) && group.length) {
          groups.push(group)
          group = []
        }
        group.push(rendered[j])
      })
      if (group.length) groups.push(group)
      items = groups
        .map((g) => `<div class="item math-unit" data-type="unit">${g.join('')}</div>`)
        .join('')
    } else items = rendered.join('')
    pageHTML.push(
      `<section class="page" data-id="${esc(p.id)}" data-source="${i}"><div class="inner">${header}<div class="content">${items}</div></div>${rodape(esc(c.nome), '', esc(data.booktype))}</section>`,
    )
  }
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(data.title)}</title><style>${css}</style></head><body class="band-${band} ${['realizador', 'professores'].includes(band) ? 'adult' : ''}" data-receita="caderno-visual/visual.ts">${cover + pageHTML.join('')}</body></html>`
  const output = resolve(out, book.book + '.html')
  writeFileSync(output, html.replaceAll(String.fromCharCode(0x2014), ':'))
  outputs.push({
    band: c.band,
    stem: book.book,
    html: relative(root, output).replaceAll('\\', '/'),
    conteudo: relative(root, path).replaceAll('\\', '/'),
    output: relative(root, resolve(out, book.book + '.pdf')).replaceAll('\\', '/'),
  })
}
writeFileSync(resolve(common, 'pesquisa/html-gerados.json'), JSON.stringify(outputs, null, 2))
const iconsDir = resolve(common, 'assets/icones')
mkdirSync(iconsDir, { recursive: true })
for (const name of ['livro', 'olho', 'toque', 'certo', 'info', 'mapa'])
  writeFileSync(resolve(iconsDir, name + '.svg'), icone(name))
console.log(JSON.stringify({ documentos: outputs.length, receita: 'caderno-visual/visual.ts' }))
