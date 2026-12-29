/** O motor dos mapas das bibliotecas: um só para as três matérias e as seis faixas. Muda o que está escrito em t5b-dados.mjs,
    o lugar desenhado (t5b-marcos.mjs) e a largura da tela. O caminho anda em ziguezague e volta na fileira de baixo. */
import { n, nome, med, desde, passo, zap, parada, ic, estrelas, barrinha, MATERIA } from './telas.mjs'
import { MAPAS, ICO } from './t5b-dados.mjs'
import { MARCOS, DO_APP, A } from './t5b-marcos.mjs'
const { svg, g, el, ball, rect, path, line, pine, bush, boat, clouds, waves, flowers } = A
/** Troca o desenho do ícone por um dos ícones reais das paradas. */
export const tro = (h, i) => { if (!ICO[i]) throw Error('icone do mapa ' + i); return h.replace(/(<svg class="ic"[^>]*>)[\s\S]*?<\/svg>/, (_, a) => `${a}${ICO[i].replace(/<(\w+)([^>]*?)\/>/g, '<$1$2></$1>')}</svg>`) }
export const icm = (i, s, w) => tro(ic('circle', s, w), i)
/** Terra de cada ilha: beira, chão e cor da placa e das paradas. */
/** As três voltas de uma ilha com quatro paradas, para o caminho nunca cruzar por cima dela mesma. */
const VAI = { a: [[0, 1], [0, 0], [1, 0], [1, 1]], b: [[1, 0], [1, 1], [0, 1], [0, 0]], z: [[1, 0], [0, 0], [0, 1], [1, 1]] }
const TERRA = [['#94bdee', '#dbeaff', 'azul'], ['#72ccad', '#d5f6df', 'verde'], ['#b59ee6', '#eae2ff', 'roxo'], ['#f0b78a', '#ffe8d2', 'laranja'], ['#eda3c4', '#ffe0ec', 'rosa'], ['#86c9cf', '#d3f3f4', 'teal']]
const AREIA = ['#e2bd6d', '#fff2cc', 'noite']
/** O mar de cada matéria: mesma água, com um tom próprio. */
export const MAR = { mat: 'linear-gradient(175deg,#ceeefd 0%,#aae3f6 55%,#92daef 100%)', fin: 'linear-gradient(175deg,#d5f5ee 0%,#aee8dd 55%,#93dccf 100%)', comp: 'linear-gradient(175deg,#e0e6ff 0%,#c3d0fb 55%,#aebff6 100%)' }
/** O lugar desenhado de cada nome. */
const LUGAR = Object.fromEntries(`Contar e comparar=cubos;Medir e organizar=regua;Igualdades e caminhos=balanca;Garantir e operar=dados;Tempo e números grandes=relogio;Contas e partes=fatias;Formas e horas=castelo;Medidas e pistas=tendaPistas
Grupos e medidas=cesta;Formas e caminhos=castelo;Dados e padrões=barras;Números e trocas=feira;Desafios finais=placar;Trocas e grupos=feira;Rotas e escolhas=placas;Formas e posições=castelo;Tempo e medidas=relogio;Pesos e grupos=balanca;Formas e peças=cubos;Caminhos e tempo=relogio;Padrões e códigos=cabine;Provas e decisões=tendaPistas
Partes e relações=fatias;Números e operações=placar;Regras e lógica=fabrica;Espaço e formas=domo;Dados e modelos=barras;Contagem e lógica=dados;Frações e proporções=fatias;Padrões e provas=ponte;Contagem e garantia=dados;Lógica e padrões=fabrica;Números e medidas=regua
Medidas e proporções=regua;Álgebra e padrões=balanca;Lógica e dados=barras;Geometria e espaço=domo;Números e padrões=placar;Razões e porcentagens=fatias;Álgebra e coordenadas=observatorio;Contagem e dados=barras;Lógica e invariantes=fabrica;Números e álgebra=balanca;Modelos e medidas=ponte
Álgebra e funções=ponte;Padrões e medidas=regua;Lógica e contagem=fabrica;Probabilidade e geometria=dados;Trigonometria e espaço=observatorio;Números e relações=balanca;Sequências e indução=foguete;Contagem e risco=dados;Provas e geometria=domo
Operações e tempo=relogio;Escolhas e trajetos=placas;Medidas e dados=barras;Escolhas e padrões=dados;Álgebra e provas=balanca
Feira da vila=feira;Parque das metas=arvore;Praça do tempo=relogio;Banco da vila=banco;Rua da bolsa=bolsa;Clube das pistas=tendaPistas
Dinheiro e escolhas=cofrinho;Metas e cálculos=agenda;Preços e economia=mercado;Poupar e investir=planta;Dinheiro e proteção=escudo;Escolhas conscientes=placas;Regras e prazos=relogio;Planos para o futuro=estufa;Fundos e resultados=bolsa;Laboratórios=laboratorio;Retorno e proteção=escudo;Trocas e escolhas=feira;Contratos e proteção=escudo;Títulos e fundos=banco;Retorno e limites=barras
Feira e consumo=mercado;Valor e consumo=mercado;Projeto e consumo=mercado;Compras e contas=mercado;Metas e taxas=agenda;Crédito e preços=banco;Ativos e riscos=bolsa;Valor e decisão=balanca;Emissão e proteção=escudo;Carteiras e limites=barras
Organize a feira=feira;Monte a cabine=cabine;Prepare o guia=biblioteca;Regras e caminhos=placas;Crie o mural=mural;Máquinas em equipe=fabrica;Prepare a feira=feira;Investigue e crie=laboratorio;Receba a turma=palco
Modelos e dados=barras;Tecnologia e sociedade=escola;Comunicação e saúde=antena;Sistemas e custo=servidor;Dados e experiência=observatorio;Comunidades digitais=mural;Código e controle=robo;Projeto e defesa=palco;Direitos e publicação=biblioteca`.split(/[;\n]/).map((x) => x.split('=')))
/** Computação sem grupos: um lugar por parada. */
const SOLO = { inventor: ['placar antena foguete palco', 'cofrinho biblioteca antena cabine escudo palco', 'estufa laboratorio antena fabrica robo mural'], arquiteto: ['tent escola fabrica biblioteca escudo palco', 'portal robo tent servidor antena biblioteca escudo escola mural palco', 'antena biblioteca cubos feira turbina placas barras escola robo fabrica'], realizador: ['agenda escola biblioteca antena placar relogio', 'observatorio servidor barras fabrica foguete escudo', 'robo relogio mercado servidor laboratorio palco'] }
export const marco = (q, x, y, s = 1) => { if (typeof q === 'function') return q(x, y, s); if (!MARCOS[q]) throw Error('lugar ' + q); return MARCOS[q](x, y, s) }
const doApp = (l) => (x, y, s) => el(x, y, 56 * s, 9 * s, '#193e6930') + g(x - 55 * s, y - 108 * s, s * 1.08, l)
/** Os lugares de um mapa: [{ nome, marco, cor, ps: [{t, i, k, passos}] }]. ab = aba (só Educação financeira, do Construtor em diante). */
export const lugares = (f, m, nv, ab) => { const d = MAPAS[f][m][nv]; let k = 0
  const L = d.lug ? d.lug.map(([t, ids], i) => ({ t, q: LUGAR[t] ?? 'castelo', c: i % 6, ps: ids.map((x) => ({ t: d.p[x - 1][0], i: d.p[x - 1][1], r: d.p[x - 1][2], k: ++k })) }))
    : d.p.map(([t, i, r], j) => ({ t: '', q: f === 'explorador' ? doApp(DO_APP[nv][j]) : SOLO[f][nv].split(' ')[j], c: j % 6, solo: 1, ps: [{ t, i, r, k: ++k }] }))
  return m === 'fin' && ab !== undefined ? L.slice(ab * 5, ab * 5 + 5).map((x, i) => ({ ...x, c: i })) : L }
export const paradas = (f, m, nv) => lugares(f, m, nv).flatMap((l) => l.ps)
/** O que cada parada treina, na frase do app (Educação financeira do Arquiteto em diante e as três matérias do Realizador). */
export const treina = (f, m, nv, k) => (MAPAS[f][m][nv].prop?.[MAPAS[f][m][nv].lug ? MAPAS[f][m][nv].lug.flatMap((l) => l[1])[k - 1] - 1 : k - 1] ?? '').replace(/^Distinguir funções e condições: (.)/, (_, a) => a.toUpperCase())
export const mundo = (f, m, nv) => MAPAS[f][m][nv].nome ?? MATERIA[m][0]
/** O título do mapa, o do app: o nome do lugar no Explorador (faisca-mapa-dados.ts:264, vila/board.js:201, computacao-explorador/jogos.js:657) e em Computação do Realizador
    (computacao-realizador/jogos.js:67). Nas outras é "Mapa de atividades" (mat-construtor/mapa.js:1541, board.js:508, arquiteto.js:781). A matéria vem sempre embaixo. */
export const tituloMapa = (f, m, nv) => f === 'explorador' ? { mat: 'Expedição dos Números', fin: 'Vila das Moedas' }[m] ?? mundo(f, m, nv) : f === 'realizador' && m === 'comp' ? mundo(f, m, nv) : 'Mapa de atividades'
export const temAbas = (f, m) => m === 'fin' && desde(f, 'construtor')
/** O nome da etapa que vem depois do mapa, como na trilha. */
export const FINAL = { mat: 'Simulado final', fin: 'Revisão final', comp: 'Simulado final' }
const PILULA = '<span style="background:#fff;border-radius:99px;padding:2px 8px'
/** Quantas estrelas tem a parada k quando `feitas` já foram terminadas. */
export const estrela = (k, feitas, meio = 0) => k <= feitas ? 3 : k === feitas + 1 ? meio : 0
/* ── desenho ── */
const suave = (ps) => ps.map((p, i) => { const a = ps[(i + ps.length - 1) % ps.length], b = p, c = ps[(i + 1) % ps.length], d = ps[(i + 2) % ps.length], r = (v) => v.toFixed(1); return `${i ? '' : `M${r(b[0])} ${r(b[1])}`}C${r(b[0] + (c[0] - a[0]) / 6)} ${r(b[1] + (c[1] - a[1]) / 6)} ${r(c[0] - (d[0] - b[0]) / 6)} ${r(c[1] - (d[1] - b[1]) / 6)} ${r(c[0])} ${r(c[1])}` }).join('') + 'Z'
/** Uma ilha de qualquer tamanho, no jeito das ilhas da Faísca: água clara em volta, beira na cor e chão claro. */
const ilha = (x, y, w, h, c, sm = 0) => { const [b, t] = c, N = 44, e = 2 / 3.7, on = Math.min(w, h) * .014
  const d = suave(Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), o = on * (Math.sin(a * 5 + sm * 1.7) + 1.3 * Math.sin(a * 3 + sm)); return [x + Math.sign(C) * Math.abs(C) ** e * (w / 2 - on * 2 + o), y + Math.sign(S) * Math.abs(S) ** e * (h / 2 - on * 2 + o)] }))
  return `<path d="${d}" fill="none" stroke="#ffffff" stroke-opacity=".38" stroke-width="30"/><path d="${d}" transform="translate(0 15)" fill="${b}" stroke="${b}" stroke-width="7"/><path d="${d}" fill="${t}" stroke="#fff" stroke-width="7"/>` }
const cargueiro = (x, y, s) => g(x, y, s, el(4, 18, 66, 9, '#ffffffa0') + path('M-62 -8H62L50 18H-48Z', '#0e7c86') + rect(-62, -14, 124, 8, 3, '#0a5a61') + rect(-44, -32, 26, 18, 2, '#ffc02e') + rect(-16, -32, 26, 18, 2, '#f45858') + rect(-30, -50, 26, 18, 2, '#16aa72') + rect(24, -46, 28, 32, 3, '#fff8e8') + rect(29, -40, 18, 9, 2, '#7fd0ff'))
const balao = (x, y, s) => g(x, y, s, path('M-34 -52A34 36 0 0 1 34 -52Q30 -22 9 -8H-9Q-30 -22 -34 -52Z', '#7c4dff') + path('M-13 -52A13 36 0 0 1 13 -52Q12 -22 5 -8H-5Q-12 -22 -13 -52Z', '#ffc02e') + line('M-8 -6L-6 8M8 -6L6 8', '#925b46', 2.500) + rect(-9, 8, 18, 14, 4, '#c98a54'))
const drone = (x, y, s) => g(x, y, s, line('M-30 -4L30 -4', '#293d66', 6) + rect(-15, -12, 30, 18, 8, '#36a3ee') + ball(0, 0, 5, '#d8f0ff') + el(-30, -12, 20, 4, '#5b6785') + el(30, -12, 20, 4, '#5b6785') + line('M-30 -4V-11M30 -4V-11', '#293d66', 4))
const passa = { mat: (x, y, s, i) => boat(x, y, s), fin: (x, y, s, i) => i % 2 ? boat(x, y, s) : cargueiro(x, y, s), comp: (x, y, s, i) => [balao, drone, boat][i % 3](x, y, s) }
const rota = (ps) => ps.slice(1).map((p, i) => { const a = ps[i], v = i % 2 ? .1 : -.1; return `M${a.x} ${a.y}Q${(a.x + p.x) / 2 - (p.y - a.y) * v} ${(a.y + p.y) / 2 + (p.x - a.x) * v} ${p.x} ${p.y}` })
const trilho = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="1 ${w * 1.9}"/>`
const larg = (t, fs) => t.length * fs * .55
/** Quebra o nome em linhas parecidas e devolve [linhas, largura da pílula]. */
const tam = (x) => x.length + .45 * (x.match(/[mw]/gi)?.length ?? 0)
const quebra = (t, fs, max) => { const ps = t.split(' ').map(tam), cabe = (max - 27) / (fs * .56), soma = ps.reduce((a, b) => a + b + 1, -1); for (let q = 1; q <= 4; q++) for (let L = soma / q; L <= cabe; L += .5) { let li = 1, u = 0, mx = 0; for (const x of ps) { if (u && u + 1 + x > L) { li++; u = x } else u += (u ? 1 : 0) + x; mx = Math.max(mx, u) } if (li <= q && mx <= L) return [li, Math.ceil(mx * fs * .56 + 27)] } return [4, max] }
/** A placa do lugar: conta as paradas prontas; Visionário em diante mostra também a barra. */
const placaLugar = (f, l, x, y, feitas, { meioX = 1, w, mini } = {}) => { const tem = l.ps.filter((p) => p.k <= feitas).length, tudo = tem === l.ps.length
  return `<div style="position:absolute;left:${Math.round(x)}px;top:${Math.round(y)}px;transform:translate(${meioX ? '-50%' : '0'},-50%);background:var(--cor-${TERRA[l.c][2]});color:#fff;border-radius:calc(var(--fx-raio)*.8);padding:6px 14px 7px;box-shadow:0 0 0 3px #fff,0 5px 0 3px rgb(15 26 51/.16);text-align:center;width:max-content;${w ? `max-width:${w}px` : 'white-space:nowrap'}"><b class="d t3" style="display:flex;align-items:center;justify-content:center;gap:6px;${mini ? 'font-size:max(16px,calc(var(--fx-cartao)*.8))' : ''}">${tudo ? ic('check', 18, 3.6) : ''}${l.t}</b>${feitas >= 0 ? `<span style="display:block;font-size:var(--fx-apoio);line-height:1.25">${tem} de ${l.ps.length}</span>` : ''}${feitas >= 0 && desde(f, 'visionario') ? `<span role="progressbar" aria-label="${l.t}" aria-valuenow="${tem}" aria-valuemin="0" aria-valuemax="${l.ps.length}" style="display:block;height:7px;margin:5px 0 2px;border-radius:9px;background:rgb(255 255 255/.34)"><i style="display:block;width:${tem / l.ps.length * 100}%;height:100%;border-radius:9px;background:var(--cor-amarelo)"></i></span>` : ''}</div>` }
/** As três rodadas da parada, com nome (Computação, do Inventor em diante). */
const rodadas = (r, e) => `<span style="display:flex;flex-direction:column;gap:2px;background:#fff;border-radius:14px;padding:7px 12px 7px 9px;font-size:var(--fx-apoio);line-height:1.25">${r.map((t, i) => `<span style="display:flex;align-items:center;gap:5px;white-space:nowrap">${estrelas(i < e ? 1 : 0, 1, '17px')}${t}</span>`).join('')}</span>`
/** O mapa. W = largura; feitas = paradas terminadas; meio = estrelas da parada de agora; filtro(p) escolhe o que fica aceso; marca(p) põe a bandeira de quem ainda tem desafio final.
    semEst tira as estrelas (não vieram); so = só os lugares, sem paradas; fim = o simulado ou a revisão final já foi feito. */
export function mapa(f, m, nv, W, { feitas = 0, meio = 0, ab, semEst, filtro, marca, so, fim, zp = 'happy', topo = 26 } = {}) {
  const L = lugares(f, m, nv, ab).map((l) => W < 500 ? { ...l, ps: l.ps.map((p) => ({ ...p, r: 0 })) } : l), P = med('parada', f), fs = med('apoio', f), fc = med('cartao', f), cel = W < 500, total = paradas(f, m, nv).length, porta = temAbas(f, m) && ab === 0
  const solo = L[0].solo, mx = Math.max(...L.map((l) => l.ps.length)), agora = feitas + 1, s0 = cel ? .78 : passo(f, { explorador: 1, inventor: .94, visionario: .9 })
  const alt = (p, w) => P + 13 + quebra(p.t, fs, w)[0] * fs * 1.25 + 6 + (p.r ? 3 * fs * 1.25 + 22 : semEst ? 0 : 26)
  /* a grade de lugares: linhas de [lugar | 'fim'] */
  const itens = [...L, 'fim'], cols = so ? (cel ? 1 : L.length > 5 ? 5 : L.length + 1) : solo ? (cel ? 2 : W < 900 ? 3 : itens.length === 5 ? 3 : 4) : cel ? 1 : W < 900 ? (mx <= 4 ? 2 : 1) : L.length === 8 ? 3 : 2
  let linhas = []; if (cols === 2 && !solo && !so && m === 'fin' && f === 'explorador') linhas = [[0, 1], [2], [3], [4, 5], [6]].map((r) => r.map((i) => itens[i])); else for (let i = 0; i < itens.length; i += cols) linhas.push(itens.slice(i, i + cols))
  const cel1 = cel && !solo && !so, fecha = (l) => so || (cel1 && l !== 'fim' && !l.ps.some((p) => p.k === agora) && !(agora > total && l === L.at(-1)))
  const emp = !so && !cel1 && !solo && L.some((l) => larg(l.t, fc) + 28 + 128 * s0 > W / (linhas.some((r) => r.length > 2) ? cols : cols) - 74)
  const lado = passo(f, { explorador: 0, inventor: 1 })
  let y = topo, terra = '', arte = '', html = '', deco = '', pts = []
  linhas.forEach((ln, r) => {
    const volta = r % 2, cw = W / (ln.length < cols && !(solo || so) ? (ln[0] === 'fim' || ln.length === 1 ? 1 : ln.length) : cols), sobra = (W - cw * ln.length) / 2; let base = y
    ln.forEach((l, j) => {
      const cx = (volta ? W - sobra - cw * (j + .5) : sobra + cw * (j + .5)), dy = cel ? 0 : (ln.length > 1 ? (j % 2 ? 26 : 0) : 0), y0 = y + dy
      if (l === 'fim') { const so1 = ln.length === 1 && !so, w = Math.min((so1 ? W : cw) - 24, solo || cols > 2 ? 300 : 330), fcx = so1 ? W / 2 : cx, h = porta ? 170 : P + 104, yi = Math.max(y0 + (so ? 34 : 62), so || cel || !j ? 0 : y + (base - y - h) / 2)
        if (so) { terra += ilha(cx, yi + 50, Math.min(cw - 30, 190), 92, AREIA, 9); arte += marco('trofeu', cx, yi + 66, .74); html += `<b style="position:absolute;left:${cx}px;top:${yi + 96}px;transform:translateX(-50%);white-space:nowrap;background:var(--cor-noite);color:#fff;border-radius:99px;padding:3px 12px;font-size:var(--fx-apoio)">${FINAL[m]}</b>`; pts.push({ x: cx, y: yi + 52, k: 999 }); base = Math.max(base, yi + 138); return }
        terra += ilha(fcx, yi + h / 2, w, h, AREIA, 9)
        if (porta) { arte += marco('portal', fcx, yi + 66, .9); pts.push({ x: fcx, y: yi + 40, k: 999 }); html += `<a href="#" class="bt b" style="position:absolute;left:${fcx}px;top:${yi + 84}px;transform:translateX(-50%);white-space:nowrap">Ir para ${ABAS(f)[1]}${ic('arrow-right', 0, 3)}</a>` } else {
          arte += marco('trofeu', fcx - 72, yi + 70, .84) + flowers(fcx + 92, yi + 46); pts.push({ x: fcx + 14, y: yi + 26 + P / 2, k: 999 }); const li = parada(f, fim ? 'check' : 'flag', FINAL[m], '', { final: 1, agora: agora > total && !fim, st: `position:absolute;left:${fcx + 14 - 105}px;top:${yi + 26}px;width:210px` }); html += li.slice(0, li.lastIndexOf(PILULA)).replace(', 0 de 3 estrelas', fim ? ', feito' : '') + '</li>'
          if (agora > total) html += zap(fim ? 'celebrating' : zp, `calc(var(--fx-zappy)*1.05)`, `position:absolute;left:${fcx + 14 + P / 2 + 14}px;top:${yi + 26 + P - med('zappy', f) * 1.05}px`) }
        base = Math.max(base, yi + h + 40); return }
      const c = TERRA[l.c], ini = L.indexOf(l)
      if (fecha(l)) { const w = so && !cel ? Math.min(cw - 26, 210) : W - 34, h = so && !cel ? 100 : 86, yi = y0 + (so && !cel ? 34 : 24), mxx = so && !cel ? cx : cx - w / 2 + 66 + (ini % 2) * 0
        terra += ilha(cx, yi + h / 2, w, h, c, ini); arte += marco(l.q, mxx, yi + (so && !cel ? 62 : 66), so && !cel ? .78 : .66); html += so && !cel ? placaLugar(f, l, cx, yi + 100, feitas, { w: cw - 8, mini: 1 }) : `<a href="#" aria-label="Abrir ${l.t || l.ps[0].t}">${placaLugar(f, l, cx + 46, yi + h / 2 - 2, feitas, { w: 236, mini: 1 })}</a>`; pts.push({ x: mxx, y: yi + (so && !cel ? 52 : 50), k: l.ps.at(-1).k }); base = Math.max(base, yi + h + (so && !cel ? 62 : 24)); return }
      /* a ilha aberta */
      const w = cw - (cel ? 14 : 24), q = l.ps.length, yi = y0 + (solo ? 52 : 44), cab = solo ? 62 : emp ? 100 : cel ? 92 : 88
      let pos, hs
      if (solo) { hs = alt(l.ps[0], w - 34); pos = [[0, 0]] }
      else if (cel || (emp && q === 4 && cols > 1)) { const nl = Math.ceil(q / 2), wl = w / 2 - 12, X = w / 4 - 2, ord = cel || q !== 4 ? null : r % 2 ? (j === ln.length - 1 ? VAI.z : VAI.b) : r && !j ? VAI.z : VAI.a
        const cr = ord ?? l.ps.map((_, i) => { const a = Math.floor(i / 2), b = i % 2; return q % 2 && i === q - 1 ? [.5, a] : [(a + volta) % 2 ? 1 - b : b, a] })
        const hl = Array.from({ length: nl }, (_, a) => Math.max(...l.ps.map((p, i) => cr[i][1] === a ? alt(p, wl) : 0)) + 14); pos = cr.map(([a, b]) => [(a * 2 - 1) * X, hl.slice(0, b).reduce((s, v) => s + v, 0), wl]); hs = hl.reduce((s, v) => s + v, 0) - 14 }
      else { const vao = q === 2 ? w * .44 : (w - (q === 3 ? Math.max(172, Math.min(186, w * .34)) : Math.min(186, w * .34))) / Math.max(1, q - 1), wb = q === 1 ? w - 40 : q === 2 ? Math.min(210, w / 2 + 16) : Math.min(214, vao * 2 - 10), ws = l.ps.map((_, i) => Math.min(wb, w - Math.abs(i - (q - 1) / 2) * vao * 2 - 6)), sn = volta ? -1 : 1, cima = Math.max(0, ...l.ps.map((p, i) => i % 2 ? alt(p, ws[i]) : 0)), baixo = Math.max(...l.ps.map((p, i) => i % 2 ? 0 : alt(p, ws[i]))), sobe = q > 3 || (q === 3 && vao < 130) ? 1 : .62
        pos = l.ps.map((_, i) => [sn * (i - (q - 1) / 2) * vao, i % 2 ? 0 : cima * sobe + 6, ws[i]]); hs = cima * sobe + 6 + baixo }
      const h = cab + hs + (solo ? 24 : 34); terra += ilha(cx, yi + h / 2, w, h, c, ini + (volta ? 2 : 0))
      if (solo) arte += marco(l.q, cx, yi + 44, .9 * s0)
      else if (emp) { arte += marco(l.q, cx, yi + 44, .88 * s0); html += placaLugar(f, l, cx, yi + 62, feitas) }
      else { const pw = larg(l.t, fc) * (cel ? .8 : 1) + 34, mw = 124 * s0 * (cel ? .9 : 1), tot = pw + mw + 6; arte += marco(l.q, Math.max(cx - tot / 2 + mw / 2, 56), yi + 58, s0 * (cel ? .86 : 1)); html += placaLugar(f, l, cx - tot / 2 + mw + 6, yi + 30, feitas, { meioX: 0, mini: cel, w: cel ? w - mw - 20 : 0 }) }
      /* o verde em volta */
      if (!cel) { const a = cx - w / 2, b = cx + w / 2; deco += solo || w < 420 ? pine(a + 22, yi + 48, .66, ini % 3) + bush(b - 26, yi + h * .52, .5) : pine(a + 42, yi + 66, .82, ini % 3) + (lado && ini % 2 ? marco(m === 'comp' ? 'antena' : 'turbina', b - 48, yi + 70, .62) : pine(b - 44, yi + 66, .74, (ini + 1) % 3)) + bush(a + 66, yi + 72, .5) + bush(cx + w * .2, yi + h - 14, .5); if (w > 420) deco += flowers(cx - w * .2, yi + h - 48) }
      l.ps.forEach((p, i) => { const [px, py, wl = w - 34] = pos[i], X = cx + px, Y = yi + cab + py, e = estrela(p.k, feitas, meio), ag = p.k === agora
        pts.push({ x: X, y: Y + P / 2, k: p.k }); let li = tro(parada(f, 'circle', p.t, p.k, { e, agora: ag, c: c[2], st: `position:absolute;left:${(X - wl / 2).toFixed(1)}px;top:${Y.toFixed(1)}px;width:${wl.toFixed(1)}px;${filtro && !filtro(p) ? 'opacity:.55;' : ''}` }).replace('max-width:210px', `max-width:${quebra(p.t, fs, wl)[1]}px`).replace('background:#fff;font-size:15px', 'background:#fff;color:var(--sz-ink);font-size:15px'), p.i)
        const co = li.lastIndexOf(PILULA); if (semEst) li = li.slice(0, co).replace(`, ${e} de 3 estrelas`, '') + '</li>'; else if (p.r) li = li.slice(0, co) + rodadas(p.r, e) + '</li>'; if (marca?.(p)) li = li.replace('</a>', `</a><span role="img" aria-label="Falta o desafio final" title="Falta o desafio final" style="position:absolute;left:calc(50% + ${P / 2 - 20}px);top:-6px;display:grid;place-items:center;width:28px;height:28px;border-radius:99px;background:var(--cor-amarelo);color:var(--sz-ink);box-shadow:0 0 0 2px #fff">${ic('flag', 16, 3)}</span>`); html += li
        if (ag) { const z = solo ? Math.max(54, Math.min(med('zappy', f) * 1.02, w / 2 - P / 2 - 10)) : !cel && q > 7 && W < 900 ? 60 : med('zappy', f) * (cel ? .9 : 1.02), dir = cel && solo ? X < W / 2 : X - P / 2 - z - 4 < cx - w / 2 + (cel ? 2 : -14); html += zap(zp, Math.round(z), `position:absolute;z-index:1;left:${(dir ? X + P / 2 + 8 : X - P / 2 - z - 8).toFixed(0)}px;top:${(Y + P - z).toFixed(0)}px`) } })
      base = Math.max(base, yi + h + 30) })
    /* o que passa na água, no vão entre as linhas */
    if (!cel) { const xs = ln.length === 1 && ln[0] === 'fim' ? [W * .16, W * .82] : [volta ? W * .985 : W * .02]; xs.forEach((x, i) => { deco += passa[m](x < 60 ? 44 : x > W - 60 ? W - 44 : x, base - (ln[0] === 'fim' ? 70 : 6), .62 + (r % 2) * .1, r + i) }) }
    y = base })
  const H = Math.round(y + 14), R = rota(pts), corta = pts.findIndex((p) => p.k > feitas), w0 = cel ? 7 : 9, f1 = corta < 0 ? R : R.slice(0, corta)
  let nuv = clouds(W * .44, 40, .55) + clouds(W * .8, 74, .5); for (let i = 1; i * 760 < H; i++) nuv += clouds(W * (i % 2 ? .5 : .1), i * 760 - 20, .5)
  const AC = 130, desenho = svg(`0 ${-AC} ${W} ${H + AC}`, waves(W, H, Math.round(H * W / 26000)) + (cel ? '' : nuv) + terra + (filtro ? '<g opacity=".38">' : '') + trilho(R.join(''), '#fff', w0) + trilho(f1.join(''), '#ffc02e', w0) + (filtro ? '</g>' : '') + deco + arte).replace('<svg ', `<svg style="position:absolute;left:0;top:${-AC}px;width:${W}px;height:${H + AC}px" `)
  return `<div style="position:relative;width:${W}px;height:${H}px">${desenho}<ol>${html}</ol></div>`
}
/** As duas partes de Educação financeira. */
export const ABAS = (f) => desde(f, 'arquiteto') ? ['Fundamentos', 'Aplicações'] : ['Dia a dia', 'Investigações']
/** Uma vista pequena da matéria, para cartão: três ilhas com os seus lugares. */
export const vista = (f, m, h = 170, nv = 0) => { const L = lugares(f, m, nv), W = 380, H = Math.round(h * 1.2), q = [L[0], L[Math.floor(L.length / 2)], L.at(-1)], b = H - 66, xs = [[70, b + 8], [194, b - 26], [312, b + 8]]
  return `<span data-corta style="display:block;height:${h}px;overflow:hidden;border-radius:calc(var(--fx-raio-carta)*.7);background:${MAR[m]}">${svg(`0 0 ${W} ${H}`, waves(W, H, 10) + clouds(40, 30, .4) + clouds(300, 38, .4) + q.map((l, i) => ilha(xs[i][0], xs[i][1] + 8, 114, 72, TERRA[[0, 1, 2][i]], i)).join('') + trilho(rota(xs.map(([x, y]) => ({ x, y: y + 24 }))).join(''), '#fff', 7) + q.map((l, i) => marco(l.q, xs[i][0], xs[i][1] + 12, .7)).join('') + passa[m](194, H - 14, .4, 0)).replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:100%" ')}</span>` }
export { TERRA }
