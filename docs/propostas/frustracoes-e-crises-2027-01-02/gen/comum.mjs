/** O que se repete neste curso: as três ferramentas, o alto de cada uma, a página do curso e o filho. */
import {
  AULAS,
  app,
  CSS as BASE,
  btn,
  CURSO,
  cel,
  corpo,
  DES,
  des,
  FILHO,
  filho,
  ini,
  ix,
  migalha,
  prim,
  quieto,
  tag,
} from './base.mjs'
import './arte.mjs'
DES.diario =
  '<path d="M22 8h60c5 0 8 3 8 8v56c0 5-3 8-8 8H22z" fill="#5B9BFF"/><path d="M22 8v72M14 22h14M14 38h14M14 54h14M14 68h14"/><path d="M40 20h38v20H40z" fill="#fff"/><path d="M42 54l8 8 22-16" stroke="#fff" stroke-width="6"/>'
DES.agoradepois =
  '<path d="M6 16h40v56H6z" fill="#FFD25A"/><path d="M62 16h40v56H62z" fill="#DDF3FF"/><path d="M6 46h40v26H6z" fill="#FF9F43"/><circle cx="82" cy="44" r="10" fill="#5B9BFF"/><path d="M49 44h10M55 39l5 5-5 5"/>'
DES.hora =
  '<path d="M54 80C24 62 8 46 8 29 8 14 20 6 32 8c10 1 18 8 22 16 4-8 12-15 22-16 12-2 24 6 24 21 0 17-16 33-46 51z" fill="#F76B61"/><path d="M34 42h12l6-12 8 24 6-12h10" stroke="#fff" stroke-width="5.5"/>'
export const F = {
  diario: {
    id: 'diario',
    nome: 'Diário das crises',
    d: 'diario',
    abre: 2,
    curto: 'Anote uma crise em poucos toques',
    pra: 'Descobrir o que se repete e testar um ajuste de cada vez.',
    na: 'Conte o que veio antes, o que ajudou e o que deu certo. O diário mostra o que se repete.',
  },
  agora: {
    id: 'agora',
    nome: 'Agora e depois',
    d: 'agoradepois',
    abre: 3,
    curto: 'Mostre o dia e a hora de parar',
    pra: 'Ajudar seu filho a ver o dia, quanto falta e o que vem depois.',
    na: 'Seu filho vê o dia dele, quanto falta e o que vem depois.',
  },
  hora: {
    id: 'hora',
    nome: 'Na hora da crise',
    d: 'hora',
    abre: 6,
    curto: 'Um passo de cada vez',
    pra: 'Saber o que fazer na hora, do jeito que funciona com o seu filho.',
    na: 'Você prepara na calma. Na hora, toca no que tá vendo e segue um passo de cada vez.',
  },
}
export const CASA = Object.values(F)
export const CSS = `${BASE}
.volta{margin:-10px 0 -8px} .volta a{display:inline-flex;align-items:center;gap:7px;min-height:44px;font-size:15.500px;font-weight:800;line-height:1.25;color:var(--aprender)}
.cel .fina{padding:14px 14px 18px;gap:14px} .cel .fina>header{flex-wrap:nowrap;gap:10px} .cel .fina .dz{width:44px;height:44px;border-radius:13px} .cel .fina .dz svg{width:34px;height:auto} .cel .fina>header h2{flex:1;min-width:0;font-size:19px;line-height:1.2} .filho.curto{padding:0 9px 0 7px;gap:6px;flex:none;max-width:132px} .cel .fina>.pra{flex:none;font-size:15.500px}
.dias{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px} .dias button{text-align:center;min-height:52px;border-radius:14px;background:var(--paper);font-weight:800;font-size:16px;line-height:1.2;color:var(--ink-2);padding:6px 4px;border:0} .dias small{display:block;font-size:14px;font-weight:700} .dias .ja{background:#D9F1E6;color:#0B6B4A} .dias .on{background:var(--blue);color:#fff}
.cena{border-radius:18px;overflow:hidden;border:1.500px solid var(--line-2);background:#fff}
.tira{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px} .tira button{display:grid;gap:6px;align-content:start;text-align:left;font-weight:800;font-size:15px;line-height:1.25;color:var(--ink);background:none;border:0;padding:0;min-width:0} .tira .q{border-radius:12px;overflow:hidden;border:3px solid var(--line-2);display:block;position:relative} .tira .on .q{border-color:var(--blue);box-shadow:0 0 0 3px var(--blue-100)} .tira small{font-size:14px;color:var(--ink-2);font-weight:700} .tira .tampa{aspect-ratio:16/9;display:grid;place-items:center;background:var(--blue-50);color:var(--blue)}
.cel .tira{grid-template-columns:repeat(2,minmax(0,1fr))}
.pista{display:grid;gap:10px;background:var(--paper);border-radius:18px;padding:18px 20px} .pista p{font-size:17px;line-height:1.5} .pista h3{font-size:21px} .cel .pista{padding:15px 15px 17px} .cel .pista h3{font-size:19px}
.fazer{display:flex;gap:12px;align-items:flex-start;background:#fff;border-radius:14px;padding:13px 15px;font-size:17px;line-height:1.45} .fazer b{display:block;color:var(--navy);font-size:16px} .fazer>svg{margin-top:1px}
.seg{display:flex;flex-wrap:wrap;gap:8px} .seg button{flex:1 1 auto;min-height:50px;border:2px solid var(--line-2);border-radius:14px;background:#fff;font-weight:800;font-size:16.500px;line-height:1.2;padding:6px 14px;color:var(--ink)} .seg button{text-align:center} .seg.cabe{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)} .seg.cabe button{min-width:0;padding:6px 4px;font-size:16px} .cel .seg.cabe button{font-size:15.500px} .seg .on{border-color:var(--blue);background:var(--blue-50);box-shadow:0 0 0 3px var(--blue-100)}
.como{display:grid;gap:8px} .como ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px} .como li{display:grid;gap:6px;font-size:15px;font-weight:700;line-height:1.2;color:var(--ink-2);align-content:start} .como li::before{content:"";height:14px;border-radius:99px;background:var(--line-2)} .como .c1::before{background:#3FAF86} .como .c2::before{background:#FFCB45} .como .c3::before{background:#FF9F43} .como .c4::before{background:#E5573F} .cel.pq .como li{font-size:13.500px;letter-spacing:-.01em} .cel.pq .btn{white-space:normal;line-height:1.2;text-align:center;max-width:100%} .como .aqui{color:var(--ink);font-weight:900}
.tres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px} .cel .tres{grid-template-columns:minmax(0,1fr);gap:10px} .cel .tres>li:has(>svg){grid-template-columns:112px minmax(0,1fr);align-items:center} .cel .tres>li>svg{object-fit:cover;height:100%!important;min-height:104px} .cel .tres .tx{padding:12px 14px;gap:4px;font-size:16px} .tres>li{border:1.500px solid var(--line-2);border-radius:18px;overflow:hidden;display:grid;align-content:start} .tres .tx{padding:14px 16px 16px;display:grid;gap:8px;font-size:16.500px;line-height:1.45} .tres h3{font-size:19px;line-height:1.2}
.esc{display:grid;gap:10px} .esc h3{font-size:19px}
.fig{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px} .fig button{display:grid;justify-items:center;align-content:start;gap:7px;min-height:104px;border:2px solid var(--line-2);border-radius:16px;background:#fff;padding:12px 6px 11px;font-weight:800;font-size:16px;line-height:1.2;color:var(--ink);min-width:0;text-align:center} .fig .on{border-color:var(--blue);background:var(--blue-50);box-shadow:0 0 0 3px var(--blue-100)} .cel .fig{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px} .cel .fig button{font-size:15px;min-height:94px;padding:10px 4px 9px} .cel.pq .fig{grid-template-columns:repeat(2,minmax(0,1fr))}
.conta{display:grid;gap:12px} .conta li{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:4px 12px;align-items:center;font-size:17px;font-weight:800;line-height:1.25} .conta .bo{grid-column:2/-1;display:flex;gap:5px} .conta .bo i{height:13px;flex:1;border-radius:5px;background:var(--line)} .conta .bo .s{background:var(--blue)} .conta.v .bo .s{background:#2E9E78} .conta em{font-style:normal;font-size:16px;font-weight:700;color:var(--ink-2)}
.reg{display:grid;gap:10px} .reg>li>button{display:flex;gap:14px;align-items:center;width:100%;text-align:left;border:1.500px solid var(--line-2);border-radius:16px;background:#fff;padding:12px 14px;min-height:72px;font-size:16.500px;line-height:1.35;color:var(--ink)} .reg span{flex:1;min-width:0} .reg small{display:block;font-size:15px;color:var(--ink-2)}
.pe-f{display:flex;gap:10px;flex-wrap:wrap;align-items:center} .cel .pe-f .btn-p{flex:1}
.cel.pq .fina .pista{padding:14px 12px}
.miudo{font-size:16px;line-height:1.45;color:var(--ink-2)}
.trilho{display:flex;gap:6px} .trilho i{flex:1;height:7px;border-radius:99px;background:var(--line-2)} .trilho .f{background:var(--blue)}`
export const cab = (f, x, o = {}) =>
  o.c
    ? `<section class="ativ fina"><header><span class="dz">${des(f.d, 34)}</span><h2>${f.nome}</h2>${o.semFilho ? '' : filho(o.quem, 1)}</header>${o.semPra ? '' : `<p class="pra"><span><b>Pra quê:</b> ${f.pra}</span></p>`}${x}</section>`
    : `<section class="ativ"><header><span class="dz">${des(f.d, 62)}</span><div class="nm"><h2>${f.nome}</h2><p>${f.na}</p></div><div class="fer">${btn('Ouvir', { i: 'volume-2' })}</div></header><div class="linha-p"><p class="pra">${ix('target', 22, 2.3)}<span><b>Pra quê:</b> ${f.pra}</span></p>${o.semFilho ? '' : filho(o.quem)}</div>${x}</section>`
/** No celular, e no tablet em pé, a volta é uma linha com a seta. */
export const cam = (n, c) =>
  c
    ? `<nav aria-label="Caminho" class="volta"><a href="#">${ix('arrow-left', 18, 2.5)}Voltar pro curso</a></nav>`
    : migalha('Aprender', 'Frustrações e crises', n)
export const ferramenta = (w, f, x, o = {}) => {
  const c = w < 720
  return app(w, `${cam(f.nome, c)}${cab(f, x, { ...o, c })}`)
}
/* ── a página do curso, com as três ferramentas acima das aulas ── */
const topo = (c, k, t) =>
  `${c ? '' : migalha('Aprender', 'Cursos', 'Frustrações e crises')}<header data-corta style="background:var(--navy);color:#fff;border-radius:22px;padding:${c ? '20px 18px' : '28px 32px'};position:relative;overflow:hidden;display:grid;gap:14px${c ? '' : `;padding-right:${t ? 236 : 300}px`}"><div style="display:flex;gap:8px">${tag('Curso', 'st')}<span class="tag" style="background:#ffffff1f;color:#fff">7 aulas</span></div><div><h1 style="font-size:${c ? 25 : 32}px;line-height:1.2;text-wrap:balance">${CURSO}</h1><p style="color:var(--navy-ink);margin-top:6px">com Vivianne Lima, psicóloga.</p></div><div style="max-width:${c ? 'none' : '560px'};display:grid;gap:7px"><div style="height:10px;border-radius:9px;background:#ffffff2b"><i style="display:block;width:${Math.round((k / 7) * 100)}%;height:100%;border-radius:9px;background:var(--star)"></i></div><span style="font-size:15px">${k} de 7 aulas concluídas</span></div><div>${btn('Continuar de onde parei', { i: 'play', st: `background:#fff;border:0;color:var(--navy);${c ? 'width:100%' : ''}` })}</div>${c ? '' : `<div style="position:absolute;right:${t ? 14 : 48}px;top:18px">${corpo('vivi', 420)}</div>`}</header>`
const cartaoF = (f, k) => {
  const ab = k >= f.abre
  return `<li class="card" style="display:grid;gap:12px;align-content:space-between;padding:18px"><div style="display:grid;gap:10px"><div class="row" style="gap:12px"><span style="display:grid;place-items:center;width:64px;height:58px;border-radius:16px;background:var(--blue-50);flex:none${ab ? '' : ';filter:grayscale(1);opacity:.65'}">${des(f.d, 48)}</span><h3 style="font-size:19px;line-height:1.2">${f.nome}</h3></div><p style="font-size:16px;line-height:1.45;color:var(--ink-2)">${f.na}</p></div>${ab ? prim('Abrir', { d: 'arrow-right', st: 'justify-self:start' }) : `<p class="row" style="gap:8px;min-height:46px;font-weight:800;font-size:16px;color:var(--ink-2)">${ix('lock', 18, 2.4)}Abre na aula ${f.abre}</p>`}</li>`
}
const linhas = (c, k) =>
  `<section class="card" style="padding:${c ? '16px 14px' : '20px 22px'}"><h2 style="margin-bottom:8px">Aulas</h2><ol style="display:grid">${AULAS.map((t, i) => `<li class="row" style="gap:14px;padding:11px 0;border-top:${i ? '1px solid var(--line)' : 0}"><span style="width:34px;height:34px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:900;font-size:15px;background:${i < k ? 'var(--ok)' : i === k ? 'var(--blue)' : 'var(--paper-2)'};color:${i <= k ? '#fff' : 'var(--ink-2)'}">${i < k ? ix('check', 17, 3) : i > k ? ix('lock', 16, 2.5) : i + 1}</span><span style="flex:1;min-width:0;font-weight:800;font-size:16.500px;line-height:1.35">${t}${i === k ? '<small style="display:block;color:var(--aprender);font-size:15px">Continue aqui</small>' : ''}</span>${i === k ? prim('Continuar', { st: 'padding:0 16px' }) : i < k ? quieto('Rever') : ''}</li>`).join('')}</ol></section>`
export const curso = (k) => (w) => {
  const c = w < 720
  return app(
    w,
    `${topo(c, k, !c && w < 1024)}<section class="card" style="display:grid;gap:16px;padding:${c ? '18px 14px' : '24px 26px'};background:var(--blue-50);border-color:var(--blue-100)"><div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div><h2>Pra usar com o ${FILHO}</h2><p style="font-size:16.500px;margin-top:2px">São um bônus do curso. Cada uma abre quando você conclui a aula dela.</p></div>${filho()}</div><ul style="display:grid;gap:12px;grid-template-columns:repeat(${c ? 1 : 3},minmax(0,1fr))">${CASA.map((f) => cartaoF(f, k)).join('')}</ul></section>${linhas(c, k)}`,
  )
}

import { usaEstilo } from './base.mjs'

usaEstilo(CSS)
