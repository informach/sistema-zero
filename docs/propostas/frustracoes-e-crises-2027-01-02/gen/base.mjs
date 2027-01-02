/** Base das telas do curso de frustrações e crises. A moldura da aula, a da ferramenta e as peças são as da proposta do curso da Helena, que já estão no aplicativo. */
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export const RAIZ = fileURLToPath(new URL('../', import.meta.url)).replace(/\\/g, '/'),
  REPO = RAIZ + '../../../'
export const ARQ = {}
for (const a of readdirSync(RAIZ + 'assets')) ARQ[a.replace(/\.\w+$/, '')] = RAIZ + 'assets/' + a
export const img = (a, st = '', alt = '') => {
  if (!ARQ[a]) throw Error('arte ' + a)
  return `<img src="/_blob/${a}" alt="${alt}" style="${st}">`
}
/* ── ícones: os da lucide, os mesmos do app ── */
const LUC = REPO + 'packages/familia/node_modules/lucide-react/dist/esm/icons/',
  cache = {}
export const ix = (n, s = 22, w = 2, st = '') => {
  cache[n] ??= Function(
    'return ' +
      readFileSync(`${LUC}${n}.js`, 'utf8').match(/__iconNode = (\[[\s\S]*?\]);\r?\nconst /)[1],
  )()
    .map(
      ([t, a]) =>
        `<${t} ${Object.entries(a)
          .filter(([k]) => k !== 'key')
          .map(([k, v]) => `${k}="${v}"`)
          .join(' ')}></${t}>`,
    )
    .join('')
  return `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;${st}">${cache[n]}</svg>`
}
/* ── desenhos do curso: os do mapa de interesses e das vinhetas das aulas ── */
export const DES = JSON.parse(
  readFileSync(
    new URL('../../vilao-em-aliado-2026-12-30/gen/desenhos.json', import.meta.url),
    'utf8',
  ),
)
export const miolo = (n) => {
  if (!DES[n]) throw Error('desenho ' + n)
  return `<g stroke="#142d53" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round">${DES[n]}</g>`
}
export const des = (n, w = 72, st = '') =>
  `<svg viewBox="0 0 108 88" width="${w}" height="${Math.round((w * 88) / 108)}" aria-hidden="true" style="flex:none;${st}">${miolo(n)}</svg>`
/* ── gente ── */
const ROSTO = {
  helena: [205, 58, 0, 62],
  julio: [205, 70, 0, 50],
  dede: [195, 62, 0, 60],
  debinha: [180, 60, 0, 60],
}
/** Rosto num círculo. A arte inteira tem 480×760; o rosto fica no alto e no meio. */
export const rosto = (q, s = 56, fundo = '#DCE9FF') => {
  if (q === 'zappy')
    return `<span style="width:${s}px;height:${s}px;flex:none;display:grid;place-items:center">${img('an-speaking', `width:${s}px;height:${s}px;object-fit:contain`)}</span>`
  if (q === 'avo')
    return `<span data-corta style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;flex:none;display:block;position:relative;background:#ffdf9c">${img('avo', `position:absolute;height:${s * 1.15}px;width:auto;left:50%;top:0;transform:translateX(-50%)`)}</span>`
  const z = { helena: 2.75, julio: 2.75, dede: 2.5, debinha: 2.35 }[q],
    y = { helena: 0.05, julio: 0.075, dede: 0.02, debinha: 0.03 }[q],
    L = s * z,
    H = (L * 760) / 480
  return `<span data-corta style="width:${s}px;height:${s}px;border-radius:50%;overflow:hidden;flex:none;display:block;position:relative;background:${fundo}">${img(q, `position:absolute;width:${L}px;height:${H}px;left:${(s - L) / 2}px;top:${-H * y * 0.55}px`)}</span>`
}
export const corpo = (q, h, st = '') => img(q, `height:${h}px;width:auto;${st}`)
export const NOME = {
  helena: 'Helena',
  julio: 'Júlio',
  dede: 'Dedé',
  debinha: 'Debinha',
  avo: 'Avó',
  zappy: 'Zappy',
  leo: 'Léo',
}
/* ── peças ── */
export const cel = (w) => w < 500
export const row = (x, g = 12, st = '') =>
  `<div style="display:flex;align-items:center;gap:${g}px;${st}">${x}</div>`
export const col = (x, g = 12, st = '') =>
  `<div style="display:flex;flex-direction:column;gap:${g}px;min-width:0;${st}">${x}</div>`
export const grade = (n, x, g = 14, st = '') =>
  `<div style="display:grid;grid-template-columns:${typeof n === 'number' ? `repeat(${n},minmax(0,1fr))` : n};gap:${g}px;${st}">${x}</div>`
export const btn = (t, o = {}) =>
  `<button type="button" class="btn btn-${o.k ?? 's'}"${o.dis ? ' disabled' : ''} style="${o.st ?? ''}">${o.i ? ix(o.i, 19, 2.3) : ''}${t}${o.d ? ix(o.d, 19, 2.3) : ''}</button>`
export const prim = (t, o = {}) => btn(t, { k: 'p', ...o })
export const quieto = (t, i, o = {}) => btn(t, { k: 'q', i, ...o })
export const tag = (t, k = 'bl', i) =>
  `<span class="tag t-${k}">${i ? ix(i, 15, 2.6) : ''}${t}</span>`
export const chip = (t, on, o = {}) =>
  `<button type="button" class="chip${on ? ' on' : ''}" aria-pressed="${!!on}" style="${o.st ?? ''}">${o.d ? des(o.d, 30) : ''}${o.i ? ix(o.i, 18, 2.3) : ''}${on && !o.d && !o.i ? ix('check', 17, 3) : ''}${t}</button>`
export const chips = (l, on = [], g = 8) =>
  `<div style="display:flex;flex-wrap:wrap;gap:${g}px">${l.map((t, i) => (Array.isArray(t) ? chip(t[0], on.includes(i), { d: t[1] }) : chip(t, on.includes(i)))).join('')}</div>`
export const kicker = (t, cor = 'var(--ink-2)') =>
  `<span class="kicker" style="color:${cor}">${t}</span>`
/** Opção de resposta. e: '' por escolher, 'on' escolhida, 'fora' as que não foram escolhidas. */
export const opcao = (t, e = '', extra = '') =>
  `<button type="button" class="op ${e}" aria-pressed="${e === 'on'}"><i>${e === 'on' ? ix('check', 15, 3.4) : ''}</i><span>${t}${extra ? `<small>${extra}</small>` : ''}</span></button>`
/** Balão de fala com o rosto de quem fala. */
export const fala = (q, t, o = {}) =>
  `<div class="fala${o.dir ? ' dir' : ''}">${rosto(q, o.s ?? 52, o.f)}<div class="bal" style="${o.st ?? ''}">${o.semNome ? '' : `<b>${NOME[q]}</b>`}<p>${t}</p></div></div>`
/** Quem pensou aqui: a barra que se repete no curso inteiro. */
export const pensou = (voce, ele, o = {}) => {
  const tot = voce[0] + ele[0] + (o.jogo?.[0] ?? 0),
    p = (v) => Math.max(8, (v / tot) * 100)
  return `<div class="pensou"><b>${o.t ?? 'Quem pensou aqui?'}</b><div class="barra" role="img" aria-label="${o.eu ?? 'Você'}: ${voce[1]}. ${o.nome ?? 'Dedé'}: ${ele[1]}.${o.jogo ? ` A atividade: ${o.jogo[1]}.` : ''}">${voce[0] ? `<i style="flex:${p(voce[0])};background:#FDB002"></i>` : ''}${o.jogo ? `<i style="flex:${p(o.jogo[0])};background:#9FB4DE"></i>` : ''}<i style="flex:${p(ele[0])};background:var(--blue)"></i></div><ul>${voce[0] ? `<li><i style="background:#FDB002"></i><span><b>${o.eu ?? 'Você'}</b> ${voce[1]}</span></li>` : ''}${o.jogo ? `<li><i style="background:#9FB4DE"></i><span><b>A atividade</b> ${o.jogo[1]}</span></li>` : ''}<li><i style="background:var(--blue)"></i><span><b>${o.nome ?? 'Dedé'}</b> ${ele[1]}</span></li></ul></div>`
}
/** O filho de quem a pessoa está falando: primeiro nome, idade e menino ou menina, ditos na aula 1. A inicial é a mesma marca de filho que a Família já usa. */
export const FILHO = 'Theo'
export const ini = (s = 30, l = 'T', f = '#0B7A54') =>
  `<span class="av" aria-hidden="true" style="width:${s}px;height:${s}px;background:${f};color:#fff;font-size:${Math.max(15, Math.round(s * 0.42))}px;flex:none">${l}</span>`
export const filho = ([n, i, f] = [FILHO, '8 anos'], curto) =>
  curto
    ? `<button type="button" class="filho curto" aria-label="${n}, ${i}. Trocar de filho">${ini(28, n[0], f)}<b>${n}</b>${ix('chevron-down', 16, 2.6)}</button>`
    : `<button type="button" class="filho" aria-label="${n}, ${i}. Trocar de filho">${ini(30, n[0], f)}<span><b>${n}</b><span class="anos">, ${i}</span></span>${ix('chevron-down', 17, 2.6)}</button>`
/** A premissa do curso numa linha: o que a tela permitiu, o que a criança exercitou e onde ela vai usar isso. Toda atividade e toda ferramenta têm este quadro. */
export const aliada = (l, o = {}) =>
  `<section class="aliada${o.pe ? ' empe' : ''}" aria-label="A tela como aliada">${[
    ['tablet', o.a ?? 'A tela permitiu'],
    ['brain', o.b ?? 'Ele exercitou'],
    ['school', o.c ?? 'Onde isso ajuda'],
  ]
    .map(([i, t], k) => `<div><i>${ix(i, 22, 2.2)}</i><p><b>${t}</b>${l[k]}</p></div>`)
    .join('')}</section>`
export const ELA = { b: 'Ela exercitou', c: 'Onde isso ajuda' },
  PODE = { a: 'A tela permite', b: 'Ele exercita', c: 'Onde isso ajuda' }
/** O cartão da atividade: nome, pra que serve (um propósito só), Ouvir e Fazer de novo. Todo controle da atividade mora aqui dentro. */
export const cartao = (t, s, d, pra, x, o = {}) =>
  `<section class="ativ at"><header><span class="dz">${des(d, 62)}</span><div class="nm"><h2>${t}</h2><p>${s}</p></div><div class="fer">${btn('Ouvir', { i: 'volume-2' })}${o.semRefazer ? '' : `<button type="button" class="btn btn-s refaz" aria-label="Fazer de novo">${ix('rotate-ccw', 19, 2.3)}<span>Fazer de novo</span></button>`}</div></header><div class="linha-p"><p class="pra">${ix('target', 22, 2.3)}<span><b>Pra quê:</b> ${pra}</span></p>${o.semFilho ? '' : filho(o.quem)}</div>${x}</section>`
/** O momento: qual dos três jeitos e o que tá acontecendo. */
export const JEITO = {
  junto: ['amizade', 'Fazer junto'],
  pista: ['search', 'Dar uma pista'],
  orienta: ['gamepad-2', 'Escolher uma atividade que orienta'],
  explica: ['message-circle', 'Pedir a explicação'],
}
export const onde = (j, t) =>
  `<div class="onde"><span class="jt">${ix({ junto: 'users-round', pista: 'search', orienta: 'compass', explica: 'message-circle' }[j], 18, 2.4)}${JEITO[j][1]}</span><p>${t}</p></div>`
/** As frases pra escolher. Cada uma: [frase, quando]. Nenhuma avisa qual é a boa. */
export const ops = (l, on) =>
  `<div class="ops">${l.map(([t, q], i) => `<button type="button" class="op ${i === on ? 'on' : on == null ? '' : 'fora'}" aria-pressed="${i === on}"><i>${i === on ? ix('check', 15, 3.4) : ''}</i><span>${q ? `<span class="qd">${q}</span>` : ''}${t}</span></button>`).join('')}</div>`
/** O que aconteceu depois da frase: a reação, quem pensou e, sem bronca, o que aquela frase faz. */
export const deu = (q, t, p, v, e, o = {}) =>
  `<div class="deu" aria-live="polite">${o.cima ?? ''}${o.lado ? `<div style="display:grid;grid-template-columns:repeat(${o.n ?? 1},minmax(0,1fr));gap:14px 20px;align-items:center">${o.lado}<div class="col" style="gap:12px">` : ''}${fala(q, t, { f: q === 'debinha' ? '#FFE1EC' : undefined })}${p ? `<p>${p}</p>` : ''}${o.lado ? '</div></div>' : ''}${o.meio ?? ''}${pensou(v, e, { nome: NOME[q] })}</div>`
/** O pé de cada momento: seguir, ou ver o que as outras frases fazem. */
export const segue = (t, c, o = {}) =>
  `<div style="display:flex;gap:10px 14px;flex-wrap:wrap;align-items:center">${prim(t, { d: 'arrow-right', st: c ? 'width:100%' : '' })}${o.so ? '' : quieto('Ver o que as outras fazem', 'eye')}</div>`
/** A frase que a pessoa marcou “Vou tentar” na aula passada. Um toque, e ela sai da frente. */
export const voltou = (fr, k) =>
  `<section class="voltou" aria-label="Da última vez"><p><b>Da última vez, você ia tentar</b>“${fr}”</p>${chips(['Deu certo', 'Ele não quis', 'Não deu tempo'], k == null ? [] : [k])}${k == null ? '' : `<span class="ok">${['Que bom! Use de novo quando aparecer uma hora parecida.', 'Acontece. Tente outro dia, com outro assunto que ele gosta.', 'Tudo bem. A frase continua guardada pra quando der.'][k]}</span>`}</section>`
/** Leve pra casa: uma coisa só pra experimentar, com o assunto do filho. Termina toda atividade. */
export const leva = (fr, depois, repare, o = {}) =>
  `<section class="agora"><div class="tit">${des(o.d ?? 'lar', 46)}<div><h3>${o.t ?? 'Leve pra casa'}</h3><p>${o.s ?? 'Com aviões, do mapa do Theo.'}</p></div></div>${o.antes ?? ''}<div class="frase"><p>“${fr}”</p><div class="dois"><div><b>Depois</b>${depois}</div><div><b>Repare se</b>${repare}</div></div><div class="ac">${o.ac ?? (o.combinado ? tag('Combinado. A gente pergunta como foi.', 'ok', 'check') : prim('Vou tentar', { i: 'check' })) + btn('Outra ideia', { i: 'refresh-cw' })}${btn('Ouvir', { i: 'volume-2' })}</div></div></section>`
/** Em que ponto da atividade a pessoa está. */
export const etapas = (l, k) =>
  `<ol class="passos">${l.map((t, i) => `<li class="${i < k ? 'feito' : i === k ? 'aqui' : ''}"${i === k ? ' aria-current="step"' : ''}><i>${i < k ? ix('check', 14, 3.4) : i + 1}</i><span>${t}</span></li>`).join('')}</ol>`
/** Duas colunas que viram uma no celular. */
export const duas = (c, e = '1.25fr', d = '1fr', al = 'start') =>
  `display:grid;grid-template-columns:${c ? 'minmax(0,1fr)' : `minmax(0,${e}) minmax(0,${d})`};gap:20px;align-items:${al}`
/* ── a aula, como ela é hoje na Família ── */
export const CURSO = 'Como ajudar seu filho autista a lidar com frustrações e evitar crises'
export const AULAS = [
  'Crise não é desobediência, é comunicação',
  'De onde vem a frustração',
  'Antes da crise: um dia que dá pra prever',
  'Antes da crise: treinar a espera num dia bom',
  'Antes da crise: um jeito de pedir',
  'Durante a crise: a intervenção inteligente',
  'Depois da crise: onde a magia acontece',
]
export const PARTES = [3, 4, 2, 3, 3, 5, 3]
const CLARO = 'background:rgb(255 255 255/.1);color:#fff;border-color:transparent'
const gomos = (k, n, c) =>
  c
    ? `<nav aria-label="Partes da aula" class="col" style="gap:8px"><span class="kicker">Parte ${k} de ${n}</span><ol style="list-style:none;margin:0;padding:0;display:flex;gap:10px">${Array.from({ length: n }, (_, i) => `<li${i + 1 === k ? ' aria-current="step"' : ''} aria-label="Parte ${i + 1}" style="flex:1;height:6px;border-radius:99px;background:${i + 1 < k ? 'var(--ok)' : i + 1 === k ? 'var(--aprender)' : 'var(--line-2)'}"></li>`).join('')}</ol></nav>`
    : `<nav aria-label="Partes da aula" class="col" style="gap:8px"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><span class="kicker">Parte ${k} de ${n}</span><span class="muted" style="font-size:15px">Você pode voltar a qualquer parte</span></div><ol style="list-style:none;margin:0;padding:0;display:flex;gap:10px">${Array.from(
        { length: n },
        (_, i) => {
          const c = i + 1 < k ? 'var(--ok)' : i + 1 === k ? 'var(--aprender)' : 'var(--line-2)',
            t = i + 1 < k ? 'var(--ok)' : i + 1 === k ? 'var(--aprender)' : 'var(--ink-2)'
          return `<li${i + 1 === k ? ' aria-current="step"' : ''} style="flex:1;display:flex;flex-direction:column;gap:6px"><span style="height:6px;border-radius:99px;background:${c}"></span><span style="font-weight:800;font-size:15px;color:${t}">Parte ${i + 1}</span></li>`
        },
      ).join('')}</ol></nav>`
const lista = (a, k, n) =>
  `<aside aria-label="Aulas do curso" style="width:320px;flex:none;background:#fff;border-left:1px solid var(--line);padding:20px 16px;display:flex;flex-direction:column;gap:4px"><div class="row" style="justify-content:space-between;padding:0 8px 8px"><h3>Aulas do curso</h3>${btn('Recolher', { k: 'q', st: 'padding:0 6px' })}</div><div class="col" style="gap:6px;padding:0 8px 10px"><div class="bar"><i style="width:${Math.round(((a - 1) / 7) * 100)}%"></i></div><span class="muted" style="font-size:15px">${a - 1} de 7 concluídas</span></div>${AULAS.map((t, i) => `<a href="#" class="la${i + 1 === a ? ' on' : ''}"><span>${i + 1 < a ? ix('check', 18, 2.8, 'color:var(--ok)') : i + 1}</span><span>Aula ${i + 1} · ${t}</span></a>${i + 1 === a ? `<ul class="lp">${Array.from({ length: n }, (_, j) => `<li style="${j + 1 < k ? 'color:var(--ok);font-weight:800' : j + 1 === k ? 'color:var(--aprender);font-weight:900' : ''}">Parte ${j + 1}${j + 1 < k ? ' · feita' : j + 1 === k ? ' · você está aqui' : ''}</li>`).join('')}</ul>` : ''}`).join('')}</aside>`
/** O rodapé é da aula, nunca da atividade: Anterior, ajuda e Próxima parte. */
const pe = (k, n, c, falta) =>
  `<div class="pe-aula" style="${c ? 'flex-wrap:wrap' : ''}">${btn(c ? 'Anterior' : 'Anterior', { i: 'arrow-left' })}${quieto('Preciso de ajuda', 'life-buoy')}<span style="flex:1"></span>${falta && !c ? `<span class="muted" style="font-size:15px">${falta}</span>` : ''}${k === n ? prim('Concluir aula', { i: 'check', st: c ? 'width:100%' : '' }) : prim('Próxima parte', { d: 'arrow-right', st: c ? 'width:100%' : '' })}</div>`
/** A largura que sobra dentro do cartão da atividade. Com o menu de aulas aberto, o computador de 1024 tem menos espaço que o tablet. */
export const util = (w) => (cel(w) ? w - 62 : w < 1024 ? w - 106 : Math.min(900, w - 400) - 58)
/** Quantas colunas cabem, com um mínimo pra cada uma. */
export const cabe = (w, n, min = 240) => (Math.floor(util(w) / n) >= min ? n : 1)
export const aula = (w, a, k, x, o = {}) => {
  const n = PARTES[a - 1],
    c = cel(w)
  if (c)
    return `<div class="tela cel${w < 380 ? ' apertada' : ''}${w < 350 ? ' pq' : ''}" style="width:${w}px"><header style="background:var(--navy);color:#fff;padding:10px 14px 12px;display:grid;gap:10px"><div class="row" style="gap:10px"><a class="btn" href="#" aria-label="Voltar ao curso" style="${CLARO};width:44px;padding:0">${ix('arrow-left', 20, 2.4)}</a><div style="flex:1;min-width:0"><span style="display:block;font-size:14px;font-weight:800;color:var(--navy-ink)">Aula ${a} de 7</span><b style="font-size:16px;line-height:1.25;display:block">${AULAS[a - 1]}</b></div></div><div class="barra">${[
      ['a-large-small', 'Texto maior'],
      ['volume-2', 'Ouvir esta parte'],
      ['list-ordered', 'Aulas'],
    ]
      .map(
        ([i, t]) =>
          `<button type="button" class="btn" style="${CLARO}">${ix(i, 18, 2.2)}${t}</button>`,
      )
      .join(
        '',
      )}</div></header><main style="padding:16px 14px 20px;display:flex;flex-direction:column;gap:16px">${gomos(k, n, 1)}${x}${o.semPe ? '' : pe(k, n, 1)}</main></div>`
  return `<div class="tela" style="width:${w}px;display:flex;flex-direction:column"><header style="background:var(--navy);color:#fff;padding:12px 24px;display:flex;align-items:center;gap:12px 16px;flex-wrap:wrap"><a class="btn" href="#" style="${CLARO}">${ix('arrow-left', 18, 2.3)}Voltar ao curso</a><div style="flex:1;min-width:240px"><span style="display:block;font-size:15px;color:var(--navy-ink);font-weight:800">${CURSO} · Aula ${a} de 7</span><b style="font-size:18px">${AULAS[a - 1]}</b></div><div class="row" style="gap:10px"><button type="button" class="btn" aria-pressed="false" style="${CLARO}">${ix('a-large-small', 20, 2.2)}Texto maior</button><button type="button" class="btn" style="${CLARO}">${ix('volume-2', 19, 2.2)}Ouvir esta parte</button><button type="button" class="btn" aria-expanded="${w >= 1024}" style="${w >= 1024 ? 'background:#fff;color:var(--navy)' : CLARO}">${ix('list-ordered', 19, 2.2)}Aulas do curso</button></div></header><div style="display:flex;flex:1"><main style="flex:1;min-width:0;padding:${w < 1024 ? '22px 24px 28px' : '28px 40px 32px'};display:flex;flex-direction:column;align-items:center"><div style="width:100%;max-width:${o.larg ?? 900}px;display:flex;flex-direction:column;gap:22px">${gomos(k, n)}${x}${o.semPe ? '' : pe(k, n, 0, o.falta)}</div></main>${w >= 1024 ? lista(a, k, n) : ''}</div></div>`
}
/* ── a página do app (menu à esquerda), para o que fica fora da aula ── */
const RAIL = [
  ['house', 'Início'],
  ['users-round', 'Minha família'],
  ['book-open', 'Aprender'],
  ['sparkles', 'Criar'],
  ['message-circle', 'Comunidade'],
]
const lk = ([i, t, q], on) =>
  `<a href="#"${on ? ' class="on" aria-current="page"' : ''}>${ix(i, 22, 2)}${t}${q ? `<span class="n">${q}</span>` : ''}</a>`
/** Como no aplicativo: até 1023 px, barra em cima e abas embaixo; de 1024 em diante, menu do lado. O tablet em pé usa a barra e as abas com a tela larga. */
export const tab = (w) => w >= 500 && w < 1024
export const app = (w, x, o = {}) =>
  cel(w) || tab(w)
    ? `<div class="tela ${tab(w) ? 'tab meio' : `cel${w < 350 ? ' pq' : ''}`}" style="width:${w}px"><header class="row" style="padding:12px ${w < 380 ? 14 : 18}px;background:var(--navy);color:#fff;justify-content:space-between">${img('fam-logo', `height:${w < 350 ? 16 : w < 380 ? 18 : 20}px;width:auto`)}<span class="row"><a href="#" aria-label="Recados" style="display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:#ffffff1f;color:#fff">${ix('mail', 22, 2)}</a><a href="#" aria-label="Conta" class="av" style="background:var(--star);color:var(--navy);font-size:15px">ML</a></span></header><main style="display:flex;flex-direction:column;gap:18px;padding:${tab(w) ? '20px 24px 34px' : '16px 14px 26px'}">${x}</main><nav aria-label="Menu principal" class="pnav">${RAIL.map(([i, t], k) => `<a href="#"${k === 2 ? ' class="on"' : ''}>${ix(i, 22, 2)}${t === 'Minha família' ? 'Família' : t}</a>`).join('')}</nav></div>`
    : `<div class="tela app${w < 1360 ? ' meio' : ''}" style="width:${w}px"><nav class="rail" aria-label="Menu principal">${img('fam-logo', 'width:206px;height:auto;margin:4px 6px 22px;align-self:flex-start')}${RAIL.map((r) => lk(r, r[1] === 'Aprender')).join('')}<div style="flex:1;min-height:60px"></div>${lk(['mail', 'Recados'])}${lk(['circle-question-mark', 'Ajuda'])}${lk(['user-round', 'Conta'])}<div class="me"><span class="av av-sm" style="background:var(--star);color:var(--navy)">ML</span><b style="color:#fff;font-size:15px;flex:1">Mariana</b>${ix('chevron-right', 18, 2)}</div></nav><main class="main" style="padding:28px 36px 48px;gap:22px;min-width:0">${x}</main></div>`
export const migalha = (...l) =>
  `<nav aria-label="Caminho" class="crumbs">${l.map((t, i) => (i < l.length - 1 ? `<a href="#">${t}</a>${ix('chevron-right', 15, 2.4)}` : `<span>${t}</span>`)).join('')}</nav>`
/* ── as telas ── */
export const TELAS = []
/** html(w). nota = post-it embaixo da prancha. novo = o que ainda não existe no sistema. o = { css, letras } troca o estilo da prancha (o admin). */
export const tela = (arq, titulo, w, html, nota = '', novo = '', o = {}) =>
  TELAS.push({ arq, titulo, w, html, nota, novo, ...o })
export const CSS = `${readFileSync(
  new URL('../../familia-mesa-2026-12-15/familia.css', import.meta.url),
  'utf8',
)
  .replace(/\/\* celular \*\/[\s\S]*$/, '')
  .replace(/\/\*[\s\S]*?\*\//g, '')}
${readFileSync(new URL('../../vilao-em-aliado-2026-12-30/gen/mais.css', import.meta.url), 'utf8')}`
export let ESTILO = ''
export const usaEstilo = (x) => {
  ESTILO = x
}
export const doc = (t, html, h) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${t.titulo}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900${t.letras ?? ''}&amp;display=swap" rel="stylesheet">
<style>
${t.css ?? (ESTILO || CSS)}
</style>
</helmet>
${html}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${t.w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {} }
}
</script>
</body>
</html>
`
