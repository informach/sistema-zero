/** As sessenta e duas figuras do Agora e depois: os momentos em que elas se separam e as peças que as telas usam. */
import { cel, des, ix, prim } from './base.mjs'
import './rotina-b.mjs'
import './rotina-c.mjs'
import { COR_ROT, NOME_ROT, ROT } from './rotina.mjs'

export const MOMENTOS = [
  ['Higiene e roupa', 'banho dentes maos banheiro pentear unha cabelo trocar tenis casaco'],
  ['Comida', 'cafe lanche comer jantar agua'],
  [
    'Brincar',
    'blocos carrinhos boneca massinha desenhar bola quebra cabaninha bici pular parque musica cachorro',
  ],
  ['Telas', 'video jogar celular computador desligar'],
  ['Escola', 'escola van mochila licao ler'],
  ['Passeio', 'carro onibus mercado loja restaurante piscina festa cinema avo casa'],
  ['Saúde', 'medico dentista remedio vacina sangue terapia'],
  ['Em casa', 'visita guardar esperar quieto'],
  ['Hora de dormir', 'pijama historia dormir acordar'],
].map(([t, l]) => [t, l.split(' ')])
const todos = MOMENTOS.flatMap(([, l]) => l)
for (const d of Object.keys(ROT))
  if (todos.filter((x) => x === d).length !== 1) throw Error('figura fora dos momentos: ' + d)
for (const d of todos) if (!ROT[d]) throw Error('figura que não existe: ' + d)
if (todos.length !== 62) throw Error('são ' + todos.length + ' figuras')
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
      : `<div role="img" aria-label="Quanto falta" style="height:${c ? (p ? 28 : 34) : 44}px;border-radius:99px;border:${c ? 4 : 5}px solid #142d53;background:#fff;overflow:hidden"><i style="display:block;height:100%;width:${r}%;background:${o.pouco ? '#F0801F' : '#FFB629'}"></i></div>`
  const grande = `<div style="display:grid;align-content:${de ? 'center' : 'start'};gap:${c ? 8 : 14}px${c || de ? '' : ';width:600px;justify-self:center'}">${caixa(a, 'aspect-ratio:5/4', `${c ? 4 : 5}px solid #142d53`)}${tempo}${nm(o.pouco ?? nome(a), c ? (p ? 24 : 29) : 40)}</div>`
  const depois = !d
    ? ''
    : de
      ? `<div style="display:grid;gap:14px;align-content:center"><p class="row" style="gap:10px;font-weight:900;font-size:27px;color:#142d53">${ix('arrow-right', 34, 3)}Depois</p>${caixa(d, 'aspect-ratio:5/4', '4px solid #C6D2E8')}${nm(nome(d), 30)}</div>`
      : `<div style="display:grid;grid-template-columns:${c ? (p ? 118 : 168) : 210}px minmax(0,1fr);gap:16px;align-items:center;background:#fff;border:3px solid #C6D2E8;border-radius:26px;padding:${p ? 7 : 9}px">${caixa(d, 'aspect-ratio:5/4;border-radius:17px', '0')}<div style="display:grid;gap:8px"><p class="row" style="gap:6px;font-weight:900;font-size:${c ? 19 : 26}px;color:#3A5078">${ix('arrow-down', 22, 3)}Depois</p>${nm(nome(d), c ? (p ? 23 : 26) : 36)}</div></div>`
  const leva = o.leva
    ? `<p class="row" style="gap:10px;font-weight:800;font-size:${c ? (p ? 16 : 19) : 24}px;line-height:1.2;color:#142d53">${des(o.leva[0], c ? 44 : 62)}${o.leva[1]}</p>`
    : ''
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:${o.pouco ? '#FFEFC4' : '#F3F7FF'};display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:${c ? 10 : 18}px;padding:${c ? '10px 18px 16px' : '20px 34px 26px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:${c ? (o.t ? 21 : 24) : 32}px;color:#142d53;white-space:nowrap">${o.t ?? 'Agora'}</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2);padding:0 4px">${ix('lock', 18, 2.3)}${w < 340 ? 'Sair' : 'Segure pra sair'}</button></div>
<div style="display:grid;${de ? `grid-template-columns:${d ? 'minmax(0,1.25fr) minmax(0,1fr)' : 'minmax(0,1fr)'};gap:48px;width:100%;max-width:${d ? 1180 : Math.round(h * 0.72)}px;justify-self:center` : `align-content:${d ? 'space-between' : 'center'};gap:${p ? 8 : 12}px`};min-height:0">${grande}${depois}</div>
<div style="display:flex;gap:10px 14px;align-items:center;justify-content:${leva ? 'space-between' : 'flex-end'};${c && !p ? 'flex-wrap:wrap' : ''}">${leva}${prim('Terminei', { i: 'check', st: `min-height:${c ? 56 : 68}px;font-size:${c ? 20 : 24}px;${c && (!p || !leva) ? 'width:100%' : c ? 'padding:0 20px' : 'padding:0 38px'}` })}</div></div>`
}
/** No celular menor, a tela da criança cabe em 640 de altura. Em pé no tablet, usa a altura dele. */
export const alturaVe = (w) =>
  w < 390 ? 640 : w < 500 ? 760 : w > 1200 ? 860 : w > 1000 ? 700 : 1024

/** O dia com duas ou três figuras. k: qual é a de agora. As que já foram ficam apagadas, com o certo em cima. */
export const veDia = (w, h, l, k, o = {}) => {
  const c = cel(w),
    de = w > h,
    p = h < 700,
    q = o.quem ?? 'm2'
  const li = (d, i) => {
    const ag = i === k,
      foi = i < k
    return `<li${ag ? ' aria-current="step"' : ''} style="display:grid;${de ? `gap:12px;align-content:center;flex:${ag ? 1.5 : 1}` : `grid-template-columns:${c ? (ag ? (w < 340 ? 136 : p ? 168 : 186) : w < 340 ? 104 : p ? 122 : 146) : ag ? 380 : 250}px minmax(0,1fr);gap:${c ? 14 : 24}px;align-items:center`};min-width:0;border-radius:${c ? 24 : 32}px;padding:${c ? 9 : 14}px;border:${ag ? (c ? 4 : 5) : 3}px solid ${ag ? '#142d53' : '#C6D2E8'};background:#fff"><span style="display:block;position:relative">${quadro(d, q, `border-radius:${c ? 15 : 22}px;${foi ? 'opacity:.35' : ''}`)}${foi ? `<i style="position:absolute;inset:0;display:grid;place-items:center;color:#0B7A54">${ix('check', c ? 62 : 96, 4)}</i>` : ''}</span><span style="display:grid;gap:3px">${ag ? `<span style="font-weight:900;font-size:${c ? 17 : 24}px;color:#0B5CD6">Agora</span>` : ''}<b style="font-size:${c ? (ag ? 25 : 20) : ag ? 38 : 28}px;line-height:1.12;color:${foi ? '#5A6885' : '#142d53'}">${nome(d)}</b></span></li>`
  }
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:#F3F7FF;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:${c ? 10 : 18}px;padding:${c ? '10px 18px 16px' : '20px 34px 26px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:${c ? 24 : 32}px;color:#142d53;white-space:nowrap">${o.t ?? 'Hoje'}</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2);padding:0 4px">${ix('lock', 18, 2.3)}${w < 340 ? 'Sair' : 'Segure pra sair'}</button></div><ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:${de ? 'row' : 'column'};gap:${c ? 10 : 20}px;justify-content:center;${de ? 'align-items:center' : ''}">${l.map(li).join('')}</ol><div style="display:flex;justify-content:flex-end">${prim(o.bt ?? 'Pronto', { i: 'check', st: `min-height:${c ? 56 : 68}px;font-size:${c ? 20 : 24}px;${c ? 'width:100%' : 'padding:0 38px'}` })}</div></div>`
}
/** Tela deitada: a figura para de crescer antes de empurrar o resto pra fora. */
const meio = (w, h) =>
  w > h ? `width:100%;max-width:${Math.round(h * 0.56)}px;justify-self:center` : ''
/** O plano mudou: a figura que saiu, riscada, a que entrou no lugar e o que continua igual. */
export const veMudou = (w, h, a, b, fica, o = {}) => {
  const c = cel(w),
    p = h < 700,
    q = o.quem ?? 'm2',
    nm = (t, f, cor = '#142d53') =>
      `<b style="font-size:${f}px;line-height:1.12;color:${cor}">${t}</b>`
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:#F3F7FF;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:${c ? 10 : 18}px;padding:${c ? '10px 18px 16px' : '20px 34px 26px'};box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:${c ? 24 : 32}px;color:#142d53">Mudou</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2);padding:0 4px">${ix('lock', 18, 2.3)}${w < 340 ? 'Sair' : 'Segure pra sair'}</button></div><div style="display:grid;gap:${p ? 8 : 14}px;align-content:center;${w > h ? `grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px 32px;width:100%;max-width:${Math.round(h * 1.2)}px;justify-self:center` : ''}"><div class="row" style="gap:14px"><span style="position:relative;display:block;width:${p ? 112 : 136}px;flex:none">${quadro(a, q, 'border-radius:16px;opacity:.4')}<svg viewBox="0 0 100 80" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%"><path d="M14 10l72 60" stroke="#C6381F" stroke-width="9" stroke-linecap="round"/></svg></span>${nm(`${nome(a)}, hoje não`, p ? 18 : 20, '#5A6885')}</div><div style="display:grid;gap:8px;${w > h ? 'grid-column:1;grid-row:1 / 3;' : ''}background:#fff;border:4px solid #142d53;border-radius:24px;padding:9px">${quadro(b, q, `border-radius:15px;${p ? 'max-width:266px;margin-inline:auto' : ''}`)}${nm(nome(b), p ? 23 : 27)}</div><div class="row" style="gap:14px;background:#fff;border:3px solid #C6D2E8;border-radius:22px;padding:8px">${quadro(fica, q, `border-radius:14px;width:${p ? 96 : 118}px;flex:none`)}<span style="display:grid;gap:2px"><span style="font-weight:900;font-size:16px;color:#0B6B4A">Continua igual</span>${nm(nome(fica), p ? 19 : 21)}</span></div></div>${prim('Ver o dia', { d: 'arrow-right', st: 'width:100%;min-height:56px;font-size:20px' })}</div>`
}
/** A espera contada: o que ele quer, e uma bola enchendo por segundo. */
export const veEspera = (w, h, d, n, k, o = {}) => {
  const c = cel(w),
    p = h < 700,
    q = o.quem ?? 'm2',
    B = Math.min(p ? 70 : 82, Math.floor((w - 36 - (n - 1) * 14) / n))
  return `<div class="tela${c ? ' cel' : ''}" style="width:${w}px;height:${h}px;background:#F3F7FF;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:12px;padding:10px 18px 18px;box-sizing:border-box"><div class="row" style="justify-content:space-between"><b style="font-size:24px;color:#142d53">${o.t ?? 'Já vem'}</b><button type="button" class="btn btn-q" aria-label="Sair, segurando o botão" style="color:var(--ink-2);padding:0 4px">${ix('lock', 18, 2.3)}${w < 340 ? 'Sair' : 'Segure pra sair'}</button></div><div style="display:grid;gap:${p ? 14 : 22}px;align-content:center;${meio(w, h)}"><div style="display:grid;gap:10px;background:#fff;border:4px solid #142d53;border-radius:24px;padding:10px">${quadro(d, q, 'border-radius:15px')}<b style="font-size:${p ? 24 : 28}px;line-height:1.1;color:#142d53">${nome(d)}</b></div><div role="img" aria-label="${k} de ${n}" style="display:flex;gap:14px;justify-content:center">${Array.from({ length: n }, (_, i) => `<i style="display:grid;place-items:center;width:${B}px;height:${B}px;border-radius:50%;box-sizing:border-box;border:4px solid #142d53;background:${i < k ? '#FFB629' : '#fff'};font-style:normal;font-weight:900;font-size:${Math.round(B * 0.5)}px;color:#142d53">${i + 1}</i>`).join('')}</div></div>${prim('Parar e entregar', { i: 'hand', st: 'width:100%;min-height:56px;font-size:19px;background:#fff;color:#142d53;border:2px solid #9FB4DE;box-shadow:none' })}</div>`
}
