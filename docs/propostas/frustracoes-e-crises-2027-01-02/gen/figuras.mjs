/** As sessenta figuras do Agora e depois: os momentos em que elas se separam e as peças que as telas usam. */
import { cel, des, ix, prim } from './base.mjs'
import './rotina-b.mjs'
import './rotina-c.mjs'
import { COR_ROT, NOME_ROT, ROT } from './rotina.mjs'

export const MOMENTOS = [
  ['Higiene e roupa', 'banho dentes maos banheiro pentear unha cabelo trocar tenis casaco'],
  ['Comida', 'cafe lanche comer jantar agua'],
  [
    'Brincar',
    'blocos carrinhos boneca massinha desenhar bola quebra bici pular parque musica cachorro',
  ],
  ['Telas', 'video jogar celular computador desligar'],
  ['Escola', 'escola van mochila licao ler'],
  ['Passeio', 'carro onibus mercado loja restaurante piscina festa cinema avo'],
  ['Saúde', 'medico dentista remedio vacina sangue terapia'],
  ['Em casa', 'visita guardar esperar quieto'],
  ['Hora de dormir', 'pijama historia dormir acordar'],
].map(([t, l]) => [t, l.split(' ')])
const todos = MOMENTOS.flatMap(([, l]) => l)
for (const d of Object.keys(ROT))
  if (todos.filter((x) => x === d).length !== 1) throw Error('figura fora dos momentos: ' + d)
for (const d of todos) if (!ROT[d]) throw Error('figura que não existe: ' + d)
if (todos.length !== 60) throw Error('são ' + todos.length + ' figuras')
/** Nomes que cabem embaixo da figura pequena. */
export const nome = (d) => NOME_ROT[d]
export const quadro = (d, quem, st = '') =>
  `<span style="display:block;aspect-ratio:5/4;border-radius:11px;overflow:hidden;${st}">${ROT[d](quem)}</span>`
/** n: quantas por linha. */
export const figs = (l, on, quem, n) =>
  `<div class="fig"${n ? ` style="grid-template-columns:repeat(${n},minmax(0,1fr))"` : ''}>${l
    .map(
      (d, i) =>
        `<button type="button" aria-pressed="${i === on}"${i === on ? ' class="on"' : ''} style="padding:5px 5px 10px;min-height:0;align-content:${d[0] === '+' ? 'center' : 'start'};justify-items:stretch">${d[0] === '+' ? `<span style="display:grid;place-items:center;color:var(--blue)">${ix(d === '+foto' ? 'camera' : 'plus', 32, 2.3)}</span>${d === '+foto' ? 'Foto de casa' : 'Outra'}` : `${quadro(d, quem)}${nome(d)}`}</button>`,
    )
    .join('')}</div>`
export const par = (a, b, quem, w = 78) =>
  `<span class="row" style="gap:5px;flex:none">${quadro(a, quem, `width:${w}px;border-radius:9px`)}${ix('arrow-right', 16, 3)}${quadro(b, quem, `width:${w}px;border-radius:9px`)}</span>`
/** O que a criança vê: a figura grande, a cor diminuindo embaixo e o que vem depois. r: quanto falta; sem ele, a barra não aparece. */
export const ve = (w, h, a, d, r, o = {}) => {
  const de = w > h,
    c = cel(w),
    p = h < 700,
    q = o.quem ?? 'm2'
  const caixa = (k, st, borda) =>
    `<div style="position:relative;border-radius:${c ? 24 : 32}px;overflow:hidden;border:${borda};min-height:0;min-width:0;background:${COR_ROT[k]};${st}"><div style="position:absolute;inset:0">${ROT[k](q)}</div></div>`
  const nm = (t, f) => `<b style="font-size:${f}px;line-height:1.1;color:#142d53">${t}</b>`
  const tempo =
    r == null
      ? ''
      : `<div role="img" aria-label="Quanto falta" style="height:${c ? (p ? 28 : 34) : 44}px;border-radius:99px;border:${c ? 4 : 5}px solid #142d53;background:#fff;overflow:hidden"><i style="display:block;height:100%;width:${r}%;background:#FFB629"></i></div>`
  const grande = `<div style="display:grid;align-content:${de ? 'center' : 'start'};gap:${c ? 8 : 14}px${c || de ? '' : ';width:600px;justify-self:center'}">${caixa(a, 'aspect-ratio:5/4', `${c ? 4 : 5}px solid #142d53`)}${tempo}${nm(nome(a), c ? (p ? 24 : 29) : 40)}</div>`
  const depois = de
    ? `<div style="display:grid;gap:14px;align-content:center"><p class="row" style="gap:10px;font-weight:900;font-size:27px;color:#142d53">${ix('arrow-right', 34, 3)}Depois</p>${caixa(d, 'aspect-ratio:5/4', '4px solid #C6D2E8')}${nm(nome(d), 30)}</div>`
    : `<div style="display:grid;grid-template-columns:${c ? (p ? 118 : 168) : 210}px minmax(0,1fr);gap:16px;align-items:center;background:#fff;border:3px solid #C6D2E8;border-radius:26px;padding:${p ? 7 : 9}px">${caixa(d, 'aspect-ratio:5/4;border-radius:17px', '0')}<div style="display:grid;gap:8px"><p class="row" style="gap:6px;font-weight:900;font-size:${c ? 19 : 26}px;color:#3A5078">${ix('arrow-down', 22, 3)}Depois</p>${nm(nome(d), c ? (p ? 23 : 26) : 36)}</div></div>`
  const leva = o.leva
    ? `<p class="row" style="gap:10px;font-weight:800;font-size:${c ? (p ? 16 : 19) : 24}px;line-height:1.2;color:#142d53">${des(o.leva[0], c ? 44 : 62)}${o.leva[1]}</p>`
    : ''
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:#F3F7FF;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:${c ? 10 : 18}px;padding:${c ? '10px 18px 16px' : '20px 34px 26px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:${c ? (o.t ? 21 : 24) : 32}px;color:#142d53;white-space:nowrap">${o.t ?? 'Agora'}</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2);padding:0 4px">${ix('lock', 18, 2.3)}${w < 340 ? 'Sair' : 'Segure pra sair'}</button></div>
<div style="display:grid;${de ? 'grid-template-columns:500px minmax(0,1fr);gap:48px' : `align-content:space-between;gap:${p ? 8 : 12}px`};min-height:0">${grande}${depois}</div>
<div style="display:flex;gap:10px 14px;align-items:center;justify-content:${leva ? 'space-between' : 'flex-end'};${c && !p ? 'flex-wrap:wrap' : ''}">${leva}${prim('Terminei', { i: 'check', st: `min-height:${c ? 56 : 68}px;font-size:${c ? 20 : 24}px;${c && (!p || !leva) ? 'width:100%' : c ? 'padding:0 20px' : 'padding:0 38px'}` })}</div></div>`
}
/** No celular menor, a tela da criança cabe em 640 de altura. Em pé no tablet, usa a altura dele. */
export const alturaVe = (w) => (w < 390 ? 640 : w < 500 ? 760 : 1024)
