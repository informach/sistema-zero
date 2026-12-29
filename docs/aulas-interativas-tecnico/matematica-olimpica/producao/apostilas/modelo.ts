/** Os tipos das aulas e o desenho das páginas das apostilas. */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CABECA, type Pessoa } from './pecas'

export const RAIZ = resolve(import.meta.dir, '../../../../..')
const COMUM = resolve(RAIZ, 'docs/aulas-interativas-tecnico/matematica-olimpica/assets')
export const PROTOTIPO = (quem: Pessoa) =>
  `file:///${resolve(RAIZ, `art/aulas/flat-2d/prototipos/${quem}.svg`).replaceAll('\\', '/')}`

/** Um pedaço da explicação: o texto de antes do desenho, o desenho e o que ele mostra. */
export type Bloco = { t: string; antes: string[]; fig: string; depois: string[] }
/** Uma pergunta para resolver na folha. `linhas` é o espaço de escrever; `fig`, um desenho para usar. */
export type Vez = { p: string; fig?: string; linhas?: number; onde?: string; r: string }

export type Nivel = 'basico' | 'intermediario' | 'avancado'
export type AulaDoAluno = {
  titulo: string
  assunto: string
  ideia: string
  partes: [Bloco, Bloco]
  /** O engano comum: a fala de quem se enganou, o desenho e a conversa. */
  engano: { t: string; quem: Pessoa; diz: string; fig: string; p: string[] }
  lembre: string
  vez: Vez[]
  /** O jogo da biblioteca que continua a aula: o nível e o título, iguais aos do app. */
  jogo?: [Nivel, string]
}
export type AulaDeAdulto = {
  titulo: string
  ideia: string
  /** A cena que abre a aula e o problema trabalhado, com o enunciado à parte. */
  partes: [Bloco, Bloco & { problema: string }]
  guarde: [string, string][]
  /** Dois casos para decidir, com a conversa sobre cada um. */
  casos: { caso: string; pergunta: string; r: string }[]
  semana: {
    t: string
    passos: string[]
    quadro: { cab: string[]; linhas: string[][]; larguras?: string }
  }
  sinal: string
}
export type Modulo = { t: string; de: number; ate: number }

const dado = (arquivo: string) =>
  `data:font/woff2;base64,${readFileSync(resolve(COMUM, 'fontes', arquivo)).toString('base64')}`

/**
 * Texto seguro para o HTML, com `**negrito**`. O valor fica na mesma linha do "R$", o milhar, na do resto do
 * número, e a pontuação e o sinal, na da fração. Notação:
 * `x^{2}`, `a_{n}`, `√{50}` e a fração em pé `{{3|4}}`.
 */
export const t = (texto: string) =>
  texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(/R\$ (?=\d)/g, () => 'R$&nbsp;')
    .replace(/(?<!\d)(\d{1,3}) (?=\d{3}(?!\d))/g, (_, n) => `${n}&nbsp;`)
    .replace(/(\d) (?=(?:cm|dm|m|km|mm|g|kg|mg|mL|L|min|h)\b)/g, (_, n) => `${n}&nbsp;`)
    .replace(/(\d&nbsp;h) (?=\d{1,2}&nbsp;min)/g, (_, h) => `${h}&nbsp;`)
    .replace(/ ([+−×÷=]) (?=[\d(…√]|\{\{)/g, (_, s) => `&nbsp;${s}&nbsp;`)
    .replace(/(\d) ([×÷]) (?=[a-z](?![a-zà-ú]))/g, (_, n, s) => `${n}&nbsp;${s}&nbsp;`)
    .replaceAll(')(', ')&#8288;(')
    .replace(/\*\*(.+?)\*\*/g, (_, s) => `<b>${s}</b>`)
    .replace(/\^\{([^{}]*)\}/g, (_, s) => `<sup>${s}</sup>`)
    .replace(/_\{([^{}]*)\}/g, (_, s) => `<sub>${s}</sub>`)
    .replace(/√\{([^{}]*)\}/g, (_, s) => `<span class="raiz">√<i>${s}</i></span>`)
    .replace(
      /((?:[\d.,]+)?&nbsp;[+−×÷=]&nbsp;)?\{\{([^{}|]*)\|([^{}|]*)\}\}((?:<\/b>)?)([.,;:?!”)]*)/g,
      (_, antes = '', a, b, fecha, ponto) => {
        const fra = `<span class="fra"><i>${a}</i><i>${b}</i></span>`
        const fim = fecha ? `<span class="fim">${ponto}</span>` : ponto
        return (antes || ponto ? `<span class="junto">${antes}${fra}${fim}</span>` : fra) + fecha
      },
    )
export const ps = (l: string[]) => l.map((x) => `<p>${t(x)}</p>`).join('')

export const css = `
@font-face{font-family:Nunito;src:url(${dado('Nunito.woff2')});font-weight:400 900}
@font-face{font-family:'Baloo 2';src:url(${dado('Baloo2.woff2')});font-weight:400 800}
@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:Nunito,Arial,sans-serif;text-rendering:geometricPrecision;color:#33405c;font-size:12.4pt;line-height:1.42;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1,h2,h3{font-family:'Baloo 2',Arial,sans-serif;color:#0f1a33;margin:0;line-height:1.12;font-weight:800}
p{margin:0;text-wrap:pretty}b{color:#0f1a33}
svg{display:block;width:100%;height:100%}
.pagina{position:relative;contain:size;width:210mm;height:297mm;padding:13mm 14mm 17mm;break-after:page;overflow:hidden;display:flex;flex-direction:column;--forte:#1d5be8;--clara:#e6eeff}
.pagina:last-child{break-after:auto}
.rodape{position:absolute;left:14mm;right:14mm;bottom:7mm;display:flex;justify-content:space-between;font-size:8.8pt;font-weight:700;color:#5d6a83}
sup,sub{font-size:.7em;line-height:0}
.raiz,.junto{white-space:nowrap}.fim{font-weight:400}.raiz i{font-style:normal;border-top:.09em solid;padding:0 .08em}
.fra{display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.02;font-size:.82em;margin:0 .12em}
.fra i{font-style:normal;padding:0 .2em}.fra i+i{border-top:.09em solid}
.explorador{font-size:13.2pt}.faisca{font-size:16.5pt;line-height:1.36}.construtor{font-size:12.8pt}.inventor{font-size:12.2pt}.arquiteto{font-size:11.6pt}.visionario,.realizador{font-size:11.2pt}
.faisca .topo h2{font-size:26pt}.faisca .topo.menor h2{font-size:16pt}.faisca h3,.faisca .titulo{font-size:19pt!important}
.faisca .fala .cara{transform:scale(1.25);margin:1mm 2mm}.faisca .jogo{font-size:12pt}.faisca .questao{gap:4mm}
.arquiteto .engano,.visionario .engano,.realizador .engano{border-color:#cfd8e8;border-radius:3mm}
.arquiteto .engano h3,.visionario .engano h3,.realizador .engano h3,.arquiteto .parte h3,.visionario .parte h3,.realizador .parte h3{font-size:14pt}
.arquiteto .fala q,.visionario .fala q,.realizador .fala q{background:#f3f6fc;border-radius:3mm}
.arquiteto .lembre,.visionario .lembre,.realizador .lembre{background:var(--clara);border-radius:3mm;border-left:1.4mm solid var(--forte)}
.arquiteto .ideia,.visionario .ideia,.realizador .ideia,.arquiteto .fig,.visionario .fig,.realizador .fig{border-radius:3mm}.sua{margin-top:4mm}.sua+.vez{margin-top:1.5mm}.guardar{margin-top:4mm}.decidir{margin-top:5mm}
h2.grande{font-size:21pt!important}.topo.menor .grande+small{font-size:11pt}
.indice h2{font-size:25pt}
.topo{display:flex;gap:4mm;align-items:center}
.num{flex:none;min-width:16mm;height:16mm;border-radius:4mm;background:var(--forte);color:#fff;font:800 22pt/16.5mm 'Baloo 2';text-align:center}
.topo small{display:block;color:var(--forte);font-weight:800;font-size:10pt}
.topo h2{font-size:21pt}
.topo.menor .num{min-width:11mm;height:11mm;font:800 15pt/11.5mm 'Baloo 2';border-radius:3mm}.topo.menor h2{font-size:14pt}.topo.menor small{font-size:9.2pt}
.ideia{margin-top:4mm;background:var(--clara);border-radius:4mm;padding:3mm 5mm}
.parte{margin-top:5mm;flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.parte h3,.titulo{font-size:15.5pt;color:var(--forte)}
.parte p+p,.engano p+p{margin-top:1mm}
.fig{flex:1 1 var(--h,60mm);min-height:30mm;margin:2.5mm 0;background:#f3f6fc;border-radius:5mm;padding:3mm 4mm}
.engano{border:.5mm solid #ffd3cc;border-radius:5mm;padding:4mm 5mm;margin-top:4mm;display:flex;flex-direction:column}
.engano h3{color:#c03b2b;font-size:15.5pt}
.engano .fig{flex:none;height:min(var(--h,44mm),54mm)}
.fala{display:flex;gap:4mm;align-items:center;margin-top:2mm}
.fala .cara{flex:none;width:15mm;height:15mm;border-radius:50%;overflow:hidden;background:#ffeeb8;position:relative}
.fala .cara img{position:absolute}
.fala q{quotes:none;background:#fff1ee;border-radius:4mm;padding:2mm 4.5mm;font-weight:800;color:#0f1a33}
.lembre{margin-top:4mm;background:#ffeeb8;border-radius:4mm;padding:3mm 5mm;font-weight:700;color:#0f1a33}
.lembre b{font-family:'Baloo 2';font-weight:800}
.vez{margin-top:4.5mm;flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:3mm}
.questao{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:8mm 1fr;gap:3mm}
.questao>i{font:800 13pt/8mm 'Baloo 2';width:8mm;height:8mm;border-radius:50%;background:var(--forte);color:#fff;text-align:center}
.questao .q{display:flex;flex-direction:column;min-height:0}
.questao .q p{color:#0f1a33;font-weight:700}
.questao .dfig{flex:1 1 var(--h,30mm);min-height:12mm;max-height:calc(var(--h,30mm) + 6mm);margin-top:1.5mm}
.escreva{flex:none;display:flex;align-items:flex-end;gap:2mm;font-size:10.4pt;font-weight:700;color:#5d6a83}
.escreva span{flex:1;border-bottom:.35mm solid #aab6cc;height:7.4mm}
.espaco{flex:1 1 9mm;min-height:4mm}
.jogo{margin-top:3mm;border-radius:4mm;background:var(--clara);padding:2.6mm 4mm;font-weight:700;color:#0f1a33;font-size:11.2pt}
.capa{padding:0;color:#fff;background:var(--forte)}
.capa .ceu{position:absolute;left:0;right:0;top:110mm;height:187mm;background:color-mix(in srgb,var(--forte) 86%,#fff);clip-path:circle(118mm at 50% 118mm)}
.capa .ceu+.ceu{background:color-mix(in srgb,var(--forte) 74%,#fff);clip-path:circle(82mm at 50% 118mm)}
.capa .texto{position:relative;text-align:center;padding:22mm 16mm 0}
.capa small{display:inline-block;background:#fff;color:var(--forte);border-radius:99mm;padding:1.6mm 8mm;font:800 15pt 'Baloo 2'}
.capa h1{color:#fff;font-size:39pt;line-height:1.04;margin-top:7mm;text-wrap:balance}
.capa .frase{margin:5mm auto 0;width:150mm;font-size:14pt;font-weight:700;line-height:1.35;text-wrap:balance}
.capa .quadro{position:absolute;background:#fff;border-radius:6mm;padding:4mm;box-shadow:0 2mm 0 rgba(15,26,51,.28)}
.capa .pessoa{position:absolute;bottom:-3mm}
.uso h2{font-size:25pt}
.uso .lead{font-size:13.4pt;margin-top:3mm;color:#0f1a33;font-weight:600}
.passos{display:grid;grid-template-columns:1fr 1fr;gap:4.5mm;margin-top:6mm}
.passos div{background:var(--clara);border-radius:4mm;padding:4mm 5mm}
.passos h3{font-size:14pt;margin-bottom:1mm;color:var(--forte)}
.uso h3.titulo{margin:7mm 0 2mm}
.dupla{flex:1;min-height:0;display:flex;gap:10mm;align-items:center;justify-content:center;margin-top:7mm;background:#fff6db;border-radius:6mm;padding:7mm 12mm}
.dupla img{height:var(--foto,104mm)}
.dupla p{position:relative;max-width:96mm;background:#fff;border-radius:6mm;padding:6mm 8mm;font-size:15pt;line-height:1.45}
.dupla p:before{content:'';position:absolute;left:-5mm;top:50%;margin-top:-4mm;border:4mm solid transparent;border-left:0;border-right:5.4mm solid #fff}
.modulos{display:flex;flex-direction:column;flex:1;justify-content:space-between;margin-top:4mm}.modulos.curto{justify-content:flex-start;gap:4mm}.modulos.curto h3{font-size:14.5pt}.modulos.curto a{font-size:12.6pt;padding:1mm 0}
.modulos h3{font-size:12.4pt;color:var(--forte);margin-bottom:.3mm}
.modulos a{display:grid;grid-template-columns:9mm 1fr 10mm;gap:3mm;color:inherit;text-decoration:none;border-bottom:.25mm solid #dde4ef;padding:.35mm 0;align-items:baseline;font-size:10.8pt;line-height:1.28}
.modulos a b{font:800 11.4pt/1 'Baloo 2';color:var(--forte);text-align:right}
.modulos a span:nth-child(2){font-weight:700;color:#0f1a33}
.respostas{columns:2;column-gap:8mm;margin-top:5mm;font-size:12pt;line-height:1.38}
.respostas section{break-inside:avoid;margin-bottom:3.6mm}
.respostas h3{font-size:13pt;color:var(--forte);margin-bottom:.4mm}
.adulto{font-size:11pt;line-height:1.42}
.adulto .parte h3,.adulto .titulo{font-size:14.4pt}
.adulto .problema{background:#fff6db;border-radius:4mm;padding:2.6mm 5mm;font-weight:700;color:#0f1a33;margin:1.5mm 0}
.guarde{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-top:2mm}
.guarde div{background:var(--clara);border-radius:4mm;padding:3mm 4mm;font-size:10.4pt}
.guarde b{display:block;font:800 12.4pt 'Baloo 2';color:var(--forte)}
.casos{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:2mm}
.casos div{border:.4mm solid #cfd8e8;border-radius:4mm;padding:3mm 4mm;font-size:10.4pt}
.casos p+p{margin-top:1mm}
.casos .pe{font-weight:800;color:#0f1a33}
.semana{margin-top:5mm;flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.semana ol{margin:1mm 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1mm;counter-reset:n}
.semana li{padding-left:7mm;position:relative;counter-increment:n}
.semana .um li{padding:0}
.semana .um li:before{display:none}
.semana li:before{content:counter(n);position:absolute;left:0;top:.3mm;width:5mm;height:5mm;border-radius:50%;background:var(--forte);color:#fff;font:800 9pt/5.3mm 'Baloo 2';text-align:center}
.preencha{flex:1 1 0;min-height:0;margin-top:3mm;display:grid;border:.4mm solid #aab6cc;border-radius:3mm;overflow:hidden;font-size:10pt}
.preencha>*{border-right:.3mm solid #cfd8e8;border-bottom:.3mm solid #cfd8e8;padding:1.4mm 2.6mm}
.preencha .cab{background:var(--clara);font-weight:800;color:#0f1a33}
.preencha .rot{font-weight:800;color:#0f1a33}
.diario{grid-template-columns:14mm 1fr 18mm 26mm 58mm;margin-top:5mm}
.diario>*{display:flex;align-items:center;font-size:11pt}
.diario a{color:#0f1a33;font-weight:700;text-decoration:none}
.diario .n{justify-content:center;font:800 14pt/1 'Baloo 2';color:var(--forte)}
.sinal{margin-top:3mm;background:#e0f4ea;border-radius:4mm;padding:2.6mm 5mm}
`

/** A foto do rosto, recortada do boneco de corpo inteiro. */
export function cara(quem: Pessoa) {
  const [x, y, r] = CABECA[quem]
  const e = 7.5 / r
  return `<span class="cara"><img src="${PROTOTIPO(quem)}" style="width:${480 * e}mm;left:${7.5 - x * e}mm;top:${7.5 - y * e}mm"></span>`
}
export const cor = (forte: string, clara: string) => `style="--forte:${forte};--clara:${clara}"`
export const topo = (n: number, sobre: string, titulo: string, menor = false) =>
  `<div class="topo${menor ? ' menor' : ''}"><div class="num">${n}</div><div><small>${t(sobre)}</small><h2>${t(titulo)}</h2></div></div>`
export const bloco = (b: Bloco & { problema?: string }) =>
  `<div class="parte"><h3>${t(b.t)}</h3>${ps(b.antes)}${b.problema ? `<p class="problema">${t(b.problema)}</p>` : ''}${figura(b.fig)}${ps(b.depois)}</div>`

let figuras = 0
export const zeraFiguras = () => {
  figuras = 0
}
/** O desenho dentro da caixa, com um número: o Word usa o mesmo desenho, fotografado. */
export const figura = (svg: string, classe = 'fig') =>
  `<div class="${classe}" data-f="${++figuras}">${svg}</div>`

export const questao = (v: Vez, i: number) =>
  `<div class="questao"><i>${i + 1}</i><div class="q"><p>${t(v.p)}</p>${v.fig ? figura(v.fig, 'dfig') : '<div class="espaco"></div>'}${Array.from(
    { length: v.linhas ?? 1 },
    (_, k) => `<div class="escreva">${k ? '' : t(v.onde ?? 'Resposta:')}<span></span></div>`,
  ).join('')}</div></div>`

export const pagina = (classe: string, cores: string, dentro: string, id = '') =>
  `<section class="pagina ${classe}"${id ? ` id="${id}"` : ''} ${cores}>${dentro}</section>`
/**
 * Ajusta o quadro de cada desenho ao que está desenhado, sem sobra nem corte, e diz à caixa a altura
 * que ele pede na largura da página. A largura fica em 600 pontos ou mais, para o tamanho das letras
 * ser parecido em todos.
 */
export const AJUSTA = `document.fonts.ready.then(()=>{document.querySelectorAll('.fig svg,.dfig svg').forEach(s=>{const m=s.getScreenCTM();let a=1e9,b=1e9,c=-1e9,d=-1e9;s.querySelectorAll('text,rect,circle,polygon,polyline,path,image').forEach(e=>{if(e.closest('clipPath')||e.closest('[clip-path]')||(e.tagName==='text'&&!e.textContent.trim()))return;const q=e.getBoundingClientRect();const v=e.tagName==='text'?q.height*.2:0;a=Math.min(a,q.left);c=Math.max(c,q.right);b=Math.min(b,q.top+v);d=Math.max(d,q.bottom-v)});a=(a-m.e)/m.a-5;c=(c-m.e)/m.a+5;b=(b-m.f)/m.d-5;d=(d-m.f)/m.d+5;const w=Math.max(c-a,600),x=(a+c-w)/2;s.setAttribute('viewBox',[x,b,w,d-b].map(n=>n.toFixed(1)).join(' '));const f=s.parentElement,l=f.classList.contains('dfig')?171:f.closest('.engano')?160:174;f.style.setProperty('--h',((d-b)*l/w+(f.classList.contains('dfig')?0:6)).toFixed(1)+'mm')});document.body.dataset.pronto='1'})`

export const documento = (titulo: string, paginas: string[]) =>
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${titulo}</title><style>${css}</style></head><body>${paginas.join('\n')}<script>${AJUSTA}</script></body></html>`
