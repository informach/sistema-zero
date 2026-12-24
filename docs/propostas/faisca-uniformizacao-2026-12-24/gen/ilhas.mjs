/** O molde dos mapas das bibliotecas: o mar e as ilhas são os do mapa de Computação da Faísca (lidos do app). */
import { readFileSync } from 'node:fs'
import { RAIZ, COR, ic, estrelas, zap } from './lib.mjs'
export const DADOS = JSON.parse(readFileSync(new URL('./mapas-dados.json', import.meta.url), 'utf8'))
const PUB = RAIZ + '../../../packages/community-kids/public/computacao-faisca/'
const base = readFileSync(PUB + 'ilhas.js', 'utf8').split('const root = ')[0]
const pecas = 'svg,g,el,ball,rect,path,line,pine,bush,beacon,hut,tent,boat,clouds,waves,ground,flowers'
const A = new Function('icons', 'images', `${base};return {${pecas}}`)({}, {})
const { svg, g, el, ball, rect, path, line, pine, bush, beacon, hut, tent, boat, clouds, waves, ground, flowers } = A
/** As três cenas de Computação saem inteiras do app, com os enfeites de cada nível. */
const cenaComp = (d) => { const j = readFileSync(PUB + d + 'jogos.js', 'utf8'), corte = j.search(/\nfunction map\(\)/); return new Function('icons', 'images', `${base};data={drafts:[],stars:[]},initial={signs:{},drafts:[]},label={},roteiro={},games=[];${j.slice(0, corte)};return seaArt(false)`)({}, {}) }
const S = '#193e6930', nv = '#293d66'
/* ── Marcos novos, no traço dos que já existem ── */
const arvore = (x, y, s) => g(x, y, s, el(0, 1, 56, 10, S) + path('M-9 0Q-4 -30 -10 -62H10Q5 -30 11 0Z', '#925b46') + line('M4 -46Q26 -54 34 -66', '#925b46', 9) + path('M-60 -84C-66 -112 -34 -128 -20 -122C-10 -148 32 -146 36 -120C64 -118 70 -84 46 -72Q0 -54 -44 -66Q-58 -70 -60 -84Z', '#1cab7b') + path('M-52 -88C-56 -108 -32 -120 -18 -112C-8 -136 22 -132 24 -112Q-10 -104 -52 -88Z', '#8dd758') + path('M16 -66H60Q58 -44 38 -44T16 -66Z', '#b5713f') + line('M20 -60H56M24 -52H52', '#7d4a2a', 3) + ball(38, -76, 13, '#36a3ee') + ball(33, -79, 3, nv) + path('M26 -76l-10 3 10 4Z', '#ffb324') + ball(-28, -94, 6, '#f45858') + ball(4, -84, 6, '#f45858'))
const castelo = (x, y, s) => g(x, y, s, el(0, 1, 74, 12, S) + rect(-58, -62, 44, 62, 5, '#4d9fdd') + rect(14, -62, 44, 62, 5, '#ffc02e') + rect(-18, -44, 36, 44, 3, '#f45858') + path('M-9 0V-14A9 9 0 0 1 9 -14V0Z', nv) + path('M-62 -62L-36 -102L-10 -62Z', '#f45858') + path('M10 -62L36 -102L62 -62Z', '#16aa72') + path('M-36 -102L-62 -62H-49Z', '#ff8a80') + path('M36 -102L10 -62H23Z', '#58ce83') + ball(0, -60, 17, '#7c4dff') + ball(-5, -65, 5, '#a98bff') + rect(-44, -46, 16, 16, 3, '#fff') + ball(36, -38, 9, '#fff') + rect(-2, -108, 4, 32, 2, nv) + path('M2 -108L26 -100L2 -91Z', '#f64e71'))
const relogio = (x, y, s) => g(x, y, s, el(0, 1, 50, 10, S) + path('M-28 0L-24 -92H24L28 0Z', '#fff1cf') + path('M8 -92H24L28 0H12Z', '#3c42751a') + path('M-34 -90L0 -136L34 -90Z', '#7c4dff') + path('M0 -136L-34 -90H-18Z', '#a98bff') + rect(-36, -94, 72, 9, 4, '#4b22c9') + ball(0, -62, 21, nv) + ball(0, -62, 16, '#fff') + line('M0 -62V-72M0 -62L7 -58', nv, 4) + path('M-10 0V-18A10 10 0 0 1 10 -18V0Z', nv) + ball(0, -140, 5, '#ffc02e'))
const cubos = (x, y, s) => { const c = (a, b, t, l, r) => g(a, b, 1, path('M0 -40L30 -25L0 -10L-30 -25Z', t) + path('M-30 -25L0 -10V24L-30 9Z', l) + path('M30 -25L0 -10V24L30 9Z', r)); return g(x, y, s, el(0, 0, 66, 11, S) + c(-30, -22, '#ffd766', '#ffb324', '#e39300') + c(30, -22, '#7fd0ff', '#36a3ee', '#1c7fc9') + c(0, -60, '#ff9d95', '#f45858', '#cf3b49')) }
const feira = (x, y, s) => g(x, y, s, el(0, 1, 76, 12, S) + rect(-56, -84, 7, 84, 3, '#925b46') + rect(49, -84, 7, 84, 3, '#925b46') + rect(-60, -40, 120, 40, 6, '#c98a54') + rect(-60, -40, 120, 9, 4, '#e0a972') + [-38, -18, 2].map((a) => ball(a, -46, 10, '#f45858')).join('') + [24, 42].map((a) => ball(a, -46, 10, '#ffb324')).join('') + path('M-68 -84L-54 -112H54L68 -84Z', '#db3860') + [0, 2, 4].map((i) => path(`M${-68 + i * 27.2} -84L${-54 + i * 21.6} -112H${-32.4 + i * 21.6}L${-40.8 + i * 27.2} -84Z`, '#fff2cd')).join('') + [0, 1, 2, 3, 4].map((i) => path(`M${-68 + i * 27.2} -85H${-40.8 + i * 27.2}V-78A13.6 12 0 0 1 ${-68 + i * 27.2} -78Z`, i % 2 ? '#db3860' : '#fff2cd')).join('') + ball(0, -16, 12, '#ffc02e') + ball(0, -16, 7, '#ffe08a'))
const placas = (x, y, s) => g(x, y, s, el(0, 1, 44, 9, S) + rect(-5, -112, 10, 112, 4, '#925b46') + path('M-8 -104H44L60 -88L44 -72H-8Z', '#16aa72') + path('M8 -64H-44L-60 -48L-44 -32H8Z', '#ffb324') + line('M10 -88H38M30 -96L38 -88L30 -80', '#fff', 6) + line('M-10 -48H-38M-30 -56L-38 -48L-30 -40', '#fff', 6))
const cofrinho = (x, y, s) => g(x, y, s, el(0, 1, 66, 11, S) + rect(-34, -20, 16, 20, 5, '#d9517f') + rect(20, -20, 16, 20, 5, '#d9517f') + el(0, -44, 56, 36, '#ff8aac') + path('M-50 -56Q-34 -84 8 -80Q-20 -70 -50 -56Z', '#ffb3c8') + path('M26 -76L46 -92L48 -64Z', '#d9517f') + el(52, -42, 13, 15, '#d9517f') + ball(48, -42, 3, '#8f1a50') + ball(56, -42, 3, '#8f1a50') + ball(32, -54, 5, nv) + line('M-54 -46Q-70 -50 -64 -62', '#d9517f', 6) + rect(-16, -82, 30, 7, 3, '#8f1a50') + ball(-1, -100, 15, '#ffc02e') + ball(-1, -100, 9, '#ffe08a'))
const agenda = (x, y, s) => g(x, y, s, el(0, 1, 60, 10, S) + rect(-34, -16, 8, 16, 3, '#925b46') + rect(26, -16, 8, 16, 3, '#925b46') + rect(-50, -100, 100, 88, 10, '#fff') + path('M-50 -76V-90Q-50 -100 -40 -100H40Q50 -100 50 -90V-76Z', '#e3701f') + rect(-30, -110, 8, 20, 4, nv) + rect(22, -110, 8, 20, 4, nv) + [0, 1, 2, 3].map((i) => rect(-38 + i * 21, -68, 13, 13, 3, '#ffe0c2')).join('') + [0, 1].map((i) => rect(-38 + i * 21, -46, 13, 13, 3, '#ffe0c2')).join('') + ball(24, -36, 17, '#16aa72') + line('M16 -36L22 -30L33 -42', '#fff', 5))
const bau = (x, y, s) => g(x, y, s, el(0, 1, 56, 10, S) + rect(-46, -42, 92, 42, 6, '#7c4dff') + path('M-46 -40V-52Q-46 -76 -22 -76H22Q46 -76 46 -52V-40Z', '#a98bff') + rect(-46, -46, 92, 8, 2, '#4b22c9') + rect(-34, -76, 9, 76, 2, '#ffc02e') + rect(25, -76, 9, 76, 2, '#ffc02e') + rect(-11, -52, 22, 22, 6, '#ffc02e') + ball(0, -42, 4, nv))
/* ── Ilha: a mesma forma, com a quarta cor e a ilhota de areia ── */
const TERRA = [null, null, null, ['#f0b78a', '#ffe8d2'], ['#e2bd6d', '#fff2cc']]
const ilha = (x, y, sx, sy, c) => c < 3 ? ground(x, y, sx, sy, c) : ground(x, y, sx, sy, 0).replaceAll('#94bdee', TERRA[c][0]).replaceAll('#dbeaff', TERRA[c][1])
export const TOM = [COR.azul, ['#0b7a54', '#005639'], COR.roxo, COR.laranja, COR.noite]
const estr = (n, s) => estrelas(n, 3, s)
/** Uma parada: círculo da ilha, número, estrelas e nome. Igual em todas as bibliotecas. */
const parada = ({ x, y, c, i, n, t, e = 0, aqui }, d, L, larg) => `<li style="position:absolute;left:${x - larg / 2}px;top:${y - d / 2}px;width:${larg}px;display:flex;flex-direction:column;align-items:center"><button type="button" data-parada aria-label="Parada ${n}: ${t}, ${e} de 3 estrelas" style="position:relative;display:grid;place-items:center;width:${d}px;height:${d}px;padding:0;border:0;border-radius:99px;background:${TOM[c][0]};color:#fff;box-shadow:0 ${Math.round(d * .09)}px 0 ${TOM[c][1]},0 0 0 ${Math.round(d * .06)}px #fff${aqui ? `,0 0 0 ${Math.round(d * .13)}px #ffc02e` : ''}"><svg width="${Math.round(d * .54)}" height="${Math.round(d * .54)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${i.includes('<') ? i : `<path d="${i}"></path>`}</svg><b style="position:absolute;right:${-d * .12}px;top:${-d * .1}px;display:grid;place-items:center;width:${Math.round(d * .38)}px;height:${Math.round(d * .38)}px;border-radius:99px;background:#fff;color:#0f1a33;font:800 ${Math.round(d * .23)}px 'Baloo 2',sans-serif;box-shadow:0 3px 0 #9db3ca">${n}</b></button><span style="margin-top:${Math.round(d * .16)}px;line-height:0">${estr(e, Math.round(L * 1.12))}</span><span class="d" style="margin-top:3px;font-size:${L}px;line-height:1.08;text-align:center;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 5px #fff,0 0 6px #fff">${t}</span>${aqui ? `<span style="position:absolute;left:${larg / 2 - d * 1.36}px;top:${-d * .3}px;pointer-events:none">${zap('happy', Math.round(d * .95))}</span>` : ''}</li>`
const trilho = (pts, w) => line(pts, '#fff', w).replace('<path', `<path stroke-dasharray="1 ${w * 1.8}"`)
const rota = (ps) => ps.map((p, k) => { if (!k) return `M${p.x} ${p.y}`; const a = ps[k - 1], mx = (a.x + p.x) / 2, my = (a.y + p.y) / 2, dx = p.x - a.x, dy = p.y - a.y, f = k % 2 ? .13 : -.13; return `Q${mx - dy * f} ${my + dx * f} ${p.x} ${p.y}` }).join('')
/** O cartão que diz por onde ir. */
const convite = (t, r, st) => `<button type="button" style="position:absolute;${st};display:flex;align-items:center;gap:20px;border:0;border-radius:28px;background:#fff;box-shadow:0 0 0 2px #d6deea,0 6px 0 2px #b9c6d9;padding:12px 14px 12px 24px;text-align:left;color:#0f1a33;font-family:inherit"><span><span style="display:block;font-size:18px;font-weight:900;color:#4a1fc4">${r}</span><span class="d" style="display:block;font-size:30px;white-space:nowrap">${t}</span></span><span style="display:grid;place-items:center;width:58px;height:58px;border-radius:99px;background:#ffc02e;box-shadow:0 4px 0 #b98100;flex:none">${ic('play', 30)}</span></button>`
export const legenda = (its, fs = 18) => `<ul style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px">${its.map(([t, c]) => `<li class="pi" style="background:${TOM[c][0]};color:#fff;min-height:42px;font-size:${fs}px">${t}</li>`).join('')}</ul>`
const MARCO = { mat: [arvore, castelo, relogio, null, cubos], fin: [feira, placas, cofrinho, agenda, bau], comp: [beacon, hut, tent] }
export const ILHAS = { mat: ['Ilha dos números', 'Ilha das formas', 'Ilha das pistas', 'Desafio 3D'], fin: ['Ilha das compras', 'Ilha das escolhas', 'Ilha do cofrinho', 'Ilha dos planos', 'Baú da Faísca'] }
const FIN2 = ['Mercadinho', 'No parque', 'Duas barracas', 'Cofrinho', 'Dois destinos', 'Combinados', 'Novas trocas', 'Na bolsa', 'Baú da Faísca']
/** As paradas de cada mapa, com os nomes e os ícones que já existem. */
export const paradasDe = (nivel) => { const d = DADOS[nivel]; const lista = nivel.startsWith('financas') && nivel !== 'financas-basico' ? FIN2.map((t, k) => [t, k < 8 ? Math.floor(k / 2) + 1 : 5]) : d.paradas; const mat = !/financas|comp/.test(nivel); return lista.map(([t, il], k) => ({ t, n: k + 1, i: d.icones[k], c: mat && k === 12 ? 4 : nivel.startsWith('comp') && k === 5 ? 4 : il - 1, il: mat && k === 12 ? 4 : il - 1 })) }
const materia = (n) => n.startsWith('fin') ? 'fin' : n.startsWith('comp') ? 'comp' : 'mat'
export const legendaDe = (nivel) => { const m = materia(nivel); return m === 'comp' ? [...DADOS[nivel].ilhas.map((t, k) => [t, k]), ['Desafio final', 4]] : m === 'mat' ? ILHAS.mat.map((t, k) => [t, k === 3 ? 4 : k]) : ILHAS.fin.map((t, k) => [t, k]) }
/** Computador: 1360 × 700. `feitas` paradas com três estrelas; a seguinte é a de agora. */
export function mar(nivel, feitas = 0, { meio = 0, convite: cv = 1 } = {}) {
  const m = materia(nivel), W = 1360, H = m === 'mat' ? 752 : 700, ps = paradasDe(nivel).map((p, k) => ({ ...p, e: k < feitas ? 3 : k === feitas ? meio : 0, aqui: k === feitas }))
  let art, d, larg, L = 19
  if (m === 'comp') {
    d = 110; larg = 210; L = 24
    const pos = nivel === 'comp-basico' ? [[148, 344], [330, 384], [507, 190], [694, 170], [864, 363], [1062, 328]] : [[148, 344], [330, 384], [507, 190], [678, 166], [864, 363], [1062, 328]]
    pos.forEach(([x, y], k) => Object.assign(ps[k], { x: x * W / 1200, y: y * W / 1200 }))
    const cru = cenaComp({ 'comp-basico': '', 'comp-intermediario': 'intermediario/', 'comp-avancado': 'avancado/' }[nivel])
    art = cru.replace('<svg ', `<svg style="position:absolute;left:0;top:0;width:${W}px;height:${W / 2}px;overflow:visible" `)
  } else {
    let s = waves(W, H, 70)
    if (m === 'mat') {
      d = 78; larg = 188; L = 21.5
      const C = [[224, 436], [680, 270], [1136, 436]]
      const loc = [[[-102, 96], [-108, -78], [98, -74], [104, 100]], [[-102, 96], [-108, -78], [98, -74], [104, 100]], [[-108, -78], [98, -74], [104, 100], [-102, 96]]]
      ps.forEach((p, k) => { if (k < 12) { const il = Math.floor(k / 4), [a, b] = loc[il][k % 4]; p.x = C[il][0] + a; p.y = C[il][1] + b } else { p.x = 660; p.y = 622 } })
      s += C.map(([x, y], k) => ilha(x, y, 1.03, 1.66, k)).join('') + ilha(680, 648, .66, .68, 4)
      s += arvore(224, 296, .82) + castelo(680, 130, .92) + relogio(1136, 296, .88) + cubos(756, 650, .5)
      s += pine(52, 326, .8, 2) + pine(396, 326, .7) + bush(72, 334, .6) + bush(224, 652, .6) + flowers(222, 462) + pine(508, 164, .75, 1) + pine(858, 166, .8, 2) + bush(836, 174, .55) + flowers(676, 296) + bush(680, 484, .55) + pine(966, 326, .7) + pine(1310, 330, .85, 2) + bush(1290, 338, .6) + flowers(1132, 462) + bush(1136, 652, .6)
      s += g(0, 0, 1, boat(478, 690, .85)) + boat(900, 700, .62) + boat(1290, 96, .62) + clouds(890, 60, .7) + clouds(396, 120, .5) + clouds(1180, 170, .5)
    } else {
      d = 94; larg = 200; L = 22
      const C = [[232, 420], [512, 214], [806, 432], [1096, 214]]
      const loc = [[-98, -4], [92, 36]]
      ps.forEach((p, k) => { if (k < 8) { const [cx, cy] = C[Math.floor(k / 2)], [a, b] = loc[k % 2]; p.x = cx + a; p.y = cy + b } else { p.x = 1190; p.y = 522 } })
      s += [1, 3, 0, 2].map((k) => ilha(C[k][0], C[k][1], .94, 1.1, k)).join('') + ilha(1186, 556, .72, .78, 4)
      s += feira(236, 340, .84) + placas(516, 136, .86) + cofrinho(810, 352, .84) + agenda(1100, 136, .84) + bau(1272, 548, .56)
      s += pine(60, 372, .8, 2) + bush(82, 380, .55) + pine(398, 366, .7) + bush(214, 566, .55) + pine(344, 168, .75, 1) + pine(676, 160, .7, 2) + bush(654, 168, .5) + bush(500, 362, .5) + pine(638, 392, .72) + pine(970, 380, .8, 2) + bush(948, 388, .55) + bush(790, 578, .5) + pine(930, 164, .72, 1) + pine(1262, 166, .85) + bush(1240, 174, .55) + bush(1084, 362, .5)
      s += g(0, 0, 1, boat(492, 560, .95)) + boat(1000, 640, .62) + boat(1316, 356, .55) + clouds(800, 74, .6) + clouds(420, 640, .45) + clouds(40, 210, .5)
    }
    s += trilho(rota(ps), 10)
    art = svg(`0 0 ${W} ${H}`, s).replace('<svg ', `<svg style="position:absolute;inset:0;width:${W}px;height:${H}px;overflow:visible" `)
  }
  const a = ps[feitas]
  return `<div style="position:relative;width:${W}px;height:${H}px;margin:0 auto">${art}<ol>${ps.map((p) => parada(p, d, L, larg)).join('')}</ol>${!cv ? '' : convite(a.t, meio ? 'Continuar' : feitas ? 'Próxima parada' : 'Vamos brincar?', 'left:0;top:6px')}</div>`
}
/** Celular e tablet em pé: as mesmas ilhas, uma embaixo da outra. */
export function marAlto(nivel, W, feitas = 0) {
  const m = materia(nivel), tab = W > 500, ps = paradasDe(nivel).map((p, k) => ({ ...p, e: k < feitas ? 3 : 0, aqui: k === feitas }))
  const n = m === 'mat' ? 3 : m === 'fin' ? 4 : 3, por = m === 'mat' ? 4 : 2, lw = tab ? 600 : W - 22, ih = (m === 'mat' ? 460 : 300) + (tab ? 30 : 0), vao = tab ? 26 : 26
  const d = tab ? 88 : 74, L = tab ? 20 : 17, larg = tab ? 230 : 150
  const cs = Array.from({ length: n }, (_, k) => [tab ? (k % 2 ? W - lw / 2 - 26 : lw / 2 + 26) : W / 2, (tab ? 70 : 40) + ih / 2 + k * (ih + vao)])
  let s = '', terra = '', y0 = cs[n - 1][1] + ih / 2, H = y0 + 20
  const q = lw * .25
  cs.forEach(([x, y], k) => {
    terra += ilha(x, y, lw / 446, ih / 296, k); const topo = y - ih / 2
    s += MARCO[m][k](x + (tab ? 0 : 0), topo + 74, tab ? .86 : .66) + pine(x - lw * .41, topo + 104, .62, k % 3) + pine(x + lw * .4, topo + 112, .7, (k + 1) % 3) + bush(x + lw * .34, topo + 118, .45) + flowers(x - 8, y + (m === 'mat' ? 24 : 60)) + bush(x - lw * .2, y + ih / 2 - 18, .5)
    const loc = m === 'mat' ? (k % 2 ? [[q, -86], [-q, -78], [-q, 96], [q, 88]] : [[-q, -86], [q, -78], [q, 96], [-q, 88]]) : (k % 2 ? [[q, -8], [-q, 26]] : [[-q, -8], [q, 26]])
    for (let j = 0; j < por; j++) { const p = ps[k * por + j]; if (p) { p.x = x + loc[j][0]; p.y = y + loc[j][1] } }
  })
  const fim = ps[n * por]
  if (fim) { const fx = tab ? (n % 2 ? W * .7 : W * .3) : W / 2, fy = y0 + (tab ? 90 : 110); terra += ilha(fx, fy + 24, .78, .82, 4); s += MARCO[m][4](fx + 88, fy + 6, .5); fim.x = fx - 12; fim.y = fy - 14; H = fy + 150 }
  s += [0, 1, 2, 3].map((k) => boat(k % 2 ? W - 40 : 44, (tab ? 520 : ih + 40) + k * (ih + vao), tab ? .7 : .4)).slice(0, n - 1).join('') + (tab ? clouds(640, 70, .7) + clouds(60, 640, .6) : '')
  const arte = svg(`0 0 ${W} ${H}`, waves(W, H, Math.round(H / 26)) + terra + trilho(rota(ps), tab ? 9 : 7) + s).replace('<svg ', `<svg style="position:absolute;inset:0;width:${W}px;height:${H}px" `)
  return `<div data-corta style="position:relative;width:${W}px;height:${H}px;overflow:hidden">${arte}<ol>${ps.map((p) => parada(p, d, L, larg)).join('')}</ol></div>`
}
export const MAR = 'linear-gradient(175deg,#ceeefd 0%,#aae3f6 55%,#92daef 100%)'
export const conviteSolto = (t, r, livre) => convite(t, r, livre ? 'position:static' : 'position:static;width:100%;justify-content:space-between').replace('position:absolute;', '')
