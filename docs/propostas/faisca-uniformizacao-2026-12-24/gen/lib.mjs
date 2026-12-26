/** Peças da Faísca (5 e 6 anos). Uma função, uma peça: o que está aqui é o padrão da proposta. */
import { medidasCSS, coresCSS, PECAS } from '../../padrao-plataforma-2026-12-24/gen/pecas.mjs'
import { trilhaCom } from '../../padrao-plataforma-2026-12-24/gen/trilha.mjs'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
export const RAIZ = new URL('../', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')
export const EXPL = RAIZ.replace('faisca-uniformizacao', 'explorador-plataforma')
const I = JSON.parse(readFileSync(new URL('./icones.json', import.meta.url), 'utf8'))
/** arquivo de cada arte: as daqui e as que já existiam na proposta do Explorador */
export const ARQ = {}
for (const d of [EXPL + 'assets/', RAIZ + 'assets/']) for (const f of readdirSync(d)) ARQ[f.replace(/\.\w+$/, '')] = d + f
const bl = RAIZ + 'gen/blobs.json'
/** nome da arte -> id no canvas publicado (enquanto não sobe, o próprio nome) */
export const BLOB = existsSync(bl) ? JSON.parse(readFileSync(bl, 'utf8')) : {}
export const USADAS = new Set()
export const ic = (n, s = 24, w = 2.6, x = '') => { if (!I[n]) throw Error('icone ' + n); return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${['play', 'star'].includes(n) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;${x}">${I[n].replace(/<(\w+)([^>]*?)\/>/g, '<$1$2></$1>')}</svg>` }
export const img = (n, st = '', alt = '') => { if (!ARQ[n]) throw Error('arte ' + n); USADAS.add(n); return `<img src="/_blob/${BLOB[n] ?? n}" alt="${alt}" style="${st}">` }
export const COR = { azul: ['#1b5cf3', '#1343b8'], verde: ['#0b7a54', '#005639'], roxo: ['#6d3bf5', '#4a1fc4'], laranja: ['#b55a00', '#7a3b00'], teal: ['#0e7c86', '#095a61'], rosa: ['#c8246f', '#8f1a50'], amarelo: ['#ffc02e', '#b98100'], noite: ['#0f1a33', '#000'], vermelho: ['#cf3f36', '#8f2620'], branco: ['#fff', '#b9c6d9'], cinza: ['#5b6785', '#3d4763'] }
export const claro = (c) => c === 'amarelo' || c === 'branco'
const FERR = { pinta: '<path d="M83.6 3.8Q85.3 3.2 87.8 3.5Q90.3 3.9 92.1 5.4Q93.8 6.9 94.5 8.6Q95.2 10.3 95 12.7Q94.8 15 81.6 33.8Q68.4 52.6 64.3 57.5Q60.2 62.3 56.6 58.6Q52.9 54.9 47.8 52.2Q42.6 49.4 51 39Q59.4 28.5 69.4 17.5Q79.5 6.5 80.6 5.4Q81.8 4.3 83.6 3.8Z" fill="#6C3AF5"></path><path d="M37.1 55.9Q39.5 54.9 40.7 55Q41.8 55.1 43.8 56Q45.8 56.9 50.2 60.6Q54.6 64.4 55.6 66.1Q56.5 67.9 56.2 70.4Q55.9 73 54.3 75.5Q52.8 78.1 48.8 81.2Q44.9 84.3 41 85.9Q37 87.5 32.6 87.5Q28.2 87.5 27.8 86.5Q27.3 85.5 28.2 84.2Q29 82.9 29.2 81.7Q29.5 80.6 28.9 75.6Q28.4 70.7 29.1 67.3Q29.8 63.9 30.9 61.7Q32.1 59.4 33.4 58.1Q34.7 56.8 37.1 55.9Z" fill="#6C3AF5"></path><path d="M5.7 86.3Q7.1 85.5 11.3 86.7Q15.6 88 18.8 88Q22.1 88 23.5 89.9Q25 91.8 28 92.4Q31 93.1 28.2 94.6Q25.3 96.1 19.1 96.1Q12.8 96.1 10 95.1Q7.3 94.1 5.6 92.7Q4 91.4 3.9 90Q3.7 88.6 4 87.9Q4.3 87.2 5.7 86.3Z" fill="#FB4AA4"></path>', molda: '<g stroke-linejoin="round" stroke-width="7"><path d="M50 7 90 29.5 50 52 10 29.5Z" fill="#3ED1BF" stroke="#3ED1BF"></path><path d="M10 29.5 50 52v42L10 71.5Z" fill="#07ACB0" stroke="#07ACB0"></path><path d="M90 29.5 50 52v42l40-22.5Z" fill="#0A7889" stroke="#0A7889"></path></g>', estudio: '<rect x="52.5" y="25" width="46" height="50" rx="8" fill="#0D64FF"></rect><circle cx="52.5" cy="50" r="10.5" fill="#fff"></circle><rect x="1.5" y="25" width="48" height="50" rx="8" fill="#FEB204"></rect><circle cx="50" cy="50" r="8.5" fill="#FEB204"></circle><path d="M14.5 38v26" stroke="#fff" stroke-width="5" stroke-linecap="round"></path><path d="M14.5 38.5c6-3.3 11.2 2.8 20.5 0v13c-9.3 2.8-14.5-3.3-20.5 0Z" fill="#fff"></path><path d="M66 50h22M79.5 41.5 88 50l-8.5 8.5" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"></path>', pensa: '<path d="M50 3c18.4 0 32 14.2 32 31.6 0 11.3-5.8 18.9-11.7 25.1-3.6 3.8-5.3 7-5.6 10.6H35.3c-.3-3.6-2-6.8-5.6-10.6C23.8 53.5 18 45.9 18 34.6 18 17.2 31.6 3 50 3Z" fill="#FCB005"></path><path d="M56 15.5 38.5 41.5h12L45.5 61 63.5 33.5H51.5Z" fill="#fff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"></path><rect x="33" y="75" width="34" height="8.5" rx="4.25" fill="#BE5F03"></rect><rect x="35.5" y="88" width="29" height="8.5" rx="4.25" fill="#BE5F03"></rect>' }
export const ferr = (t, s = 64) => `<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true" style="flex:none">${FERR[t]}</svg>`
export const CSS = `body{margin:0}a{color:inherit;text-decoration:none}button{font-family:inherit;cursor:pointer}*{box-sizing:border-box}p,h1,h2,h3,ul,ol{margin:0;padding:0}ul,ol{list-style:none}
.tela{font-family:Nunito,'Trebuchet MS',sans-serif;color:#0f1a33;background:#e9eef6;font-weight:800;font-size:20px;line-height:1.35}
.d{font-family:'Baloo 2','Trebuchet MS',sans-serif;font-weight:800;letter-spacing:-.01em;line-height:1.08}
.carta{background:#fff;border-radius:28px;box-shadow:0 0 0 2px #d6deea,0 5px 0 2px #b9c6d9}
.bt{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:68px;padding:0 28px;border:0;border-radius:22px;font-weight:900;font-size:22px;line-height:1.1;background:var(--c);color:var(--t);box-shadow:0 6px 0 var(--g);text-align:center}
.bt.g{min-height:84px;padding:0 42px;border-radius:25px;font-size:28px}
.bt.b{background:#fff;color:#1b5cf3;box-shadow:0 0 0 2px #d6deea,0 6px 0 2px #b9c6d9}
.bt.k{color:#0f1a33;padding:0 24px 0 14px}.bt.v{flex-direction:column;gap:6px;min-height:92px;padding:8px 6px;font-size:18px;flex:1;min-width:0}
.ou{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:56px;padding:0 20px;border:0;border-radius:99px;background:#fff;color:#1b5cf3;font-weight:900;font-size:20px;flex:none;box-shadow:0 0 0 2px #d6deea,0 4px 0 2px #b9c6d9}
.ou.r{width:56px;padding:0}
.qd{display:grid;place-items:center;flex:none;width:64px;height:64px;border:0;border-radius:22px;background:#fff;color:#0f1a33;box-shadow:0 0 0 2px #d6deea,0 5px 0 2px #b9c6d9}
.la{display:grid;place-items:center;flex:none;color:#fff;box-shadow:inset 0 -4px 0 rgb(0 0 0 / .18)}
.bl{border-radius:32px;color:#fff;box-shadow:0 8px 0 var(--g);background:var(--c);position:relative;overflow:hidden}
.pi{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 18px;border-radius:99px;font-weight:900;font-size:18px;white-space:nowrap}
.mu{color:#46536e}.ba{position:relative;background:#fff;border-radius:24px;box-shadow:0 0 0 2px #d6deea,0 5px 0 2px #b9c6d9}
.ba::before{content:"";position:absolute;left:-11px;top:50%;margin-top:-11px;width:22px;height:22px;background:inherit;transform:rotate(45deg);box-shadow:-2px 2px 0 0 #d6deea}
.ba.cima::before{left:40px;top:-11px;margin-top:0;box-shadow:-2px -2px 0 0 #d6deea}
.mi{display:flex;align-items:center;gap:16px;min-height:68px;padding:8px 10px;border-radius:20px;font-weight:800;font-size:20px;color:#cbd4e8}`
export const lad = (i, c, s = 52) => `<span class="la" style="background:${COR[c]?.[0] ?? c};color:${claro(c) ? '#0f1a33' : '#fff'};width:${s}px;height:${s}px;border-radius:${Math.round(s * .3)}px">${ic(i, Math.round(s * .56), 2.5)}</span>`
/* ── Os botões: o nome diz a função; cor, ícone e tamanho vêm junto ── */
const cheio = (c, i, t, { g, full, st = '', v } = {}) => `<button type="button" class="bt${g ? ' g' : ''}${v ? ' v' : ''}" style="--c:${COR[c][0]};--g:${COR[c][1]};--t:${claro(c) ? '#0f1a33' : '#fff'};${full ? 'width:100%;' : ''}${st}">${i ? ic(i, g ? 32 : 26, 3) : ''}<span>${t}</span></button>`
const figura = (i, c, t, { g, full, st = '', v } = {}) => `<button type="button" class="bt b k${g ? ' g' : ''}${v ? ' v' : ''}" style="${full ? 'width:100%;' : ''}${st}">${lad(i, c, g && !v ? 52 : 44)}<span>${t}</span></button>`
export const seguir = (t = 'Continuar', x = {}) => cheio('amarelo', x.i ?? 'play', t, { g: 1, ...x })
export const confirmar = (t = 'Conferir', x = {}) => cheio('verde', x.i ?? 'check', t, { g: 1, ...x })
export const denovo = (x = {}) => cheio('azul', x.i ?? 'refresh-cw', x.t ?? 'Tentar de novo', x)
export const adulto = (x = {}) => cheio('noite', 'users', x.t ?? 'Chamar um adulto', x)
export const outro = (t, i, { g, full, st = '' } = {}) => `<button type="button" class="bt b${g ? ' g' : ''}" style="${full ? 'width:100%;' : ''}${st}">${i ? ic(i, g ? 30 : 26, 2.8) : ''}<span>${t}</span></button>`
export const abrir = (t, i, c, x = {}) => cheio(c, i, t, x)
export const dica = (x) => figura('lightbulb', 'amarelo', 'Dica', { g: 1, ...x })
export const recomecar = (x) => figura('rotate-ccw', 'cinza', 'Recomeçar', { g: 1, ...x })
export const vercomo = (x) => figura('eye', 'azul', 'Ver como', { g: 1, ...x })
export const ajuda = (x = {}) => figura('circle-help', 'amarelo', x.t ?? 'Me ajuda', x)
export const falar = (x = {}) => figura('mic', 'azul', x.t ?? 'Falar', x)
/** Tirar é a caixa cinza: dá para trazer de volta. vez: apaga de vez, com a lixeira vermelha. */
export const tirar = (t = 'Tirar', x = {}) => x.vez ? figura('trash-2', 'vermelho', t, x) : figura('archive', 'cinza', t, x)
export const surpresa = (x = {}) => figura('sparkles', 'roxo', 'Me surpreenda', x)
export const desfazer = (x = {}) => figura('undo-2', 'cinza', 'Desfazer', x)
export const vermais = (t = 'Ver mais') => outro(t, 'chevron-down')
export const ouvir = (r) => r ? `<button type="button" class="ou r" aria-label="Ouvir">${ic('volume-2', 27)}</button>` : `<button type="button" class="ou">${ic('volume-2', 27)}Ouvir</button>`
export const voltar = (l = 'Voltar') => `<a href="#" class="qd" aria-label="${l}">${ic('arrow-left', 32, 3.2)}</a>`
export const fechar = (l = 'Fechar') => `<button type="button" class="qd" aria-label="${l}">${ic('x', 32, 3.4)}</button>`
export const paraAdulto = (r) => r ? `<button type="button" class="qd" aria-label="Para o adulto">${ic('users', 30, 2.8)}</button>` : `<button type="button" class="ou" style="color:#0f1a33">${ic('users', 26)}Para o adulto</button>`
export const apoios = () => `<button type="button" class="ou" style="color:#0f1a33">${ic('accessibility', 26)}Apoios</button>`
export const guardado = (t = 'Guardado') => `<span role="status" class="pi" style="min-height:48px;background:#dff3ea;color:#005639">${ic('check', 22, 3.4)}${t}</span>`
export const abas = (its) => `<div role="group" class="carta" style="display:flex;gap:6px;padding:7px;border-radius:24px;width:max-content;max-width:100%">${its.map(([t, i, on]) => `<button type="button" aria-pressed="${!!on}" class="bt" style="min-height:56px;padding:0 22px;border-radius:18px;font-size:20px;--c:${on ? '#1b5cf3' : 'transparent'};--g:${on ? '#1343b8' : 'transparent'};--t:${on ? '#fff' : '#0f1a33'};box-shadow:${on ? '0 4px 0 #1343b8' : 'none'}">${i ? ic(i, 24) : ''}<span>${t}</span></button>`).join('')}</div>`
export const pil = (t, bg, fg, i) => `<span class="pi" style="background:${bg};color:${fg}">${i ? ic(i, 22, 2.8) : ''}${t}</span>`
export const estrelas = (f, n = 3, s = 40, v = '#c3cede') => `<span role="img" aria-label="${f} de ${n} estrelas" style="display:inline-flex;gap:${Math.round(s * .16)}px">${Array.from({ length: n }, (_, i) => `<span style="color:${i < f ? '#ffc02e' : v};line-height:0">${ic('star', s, 2)}</span>`).join('')}</span>`
/* ── Zappy animado (Edi SVG oficial) e arte ── */
export const zap = (p = 'speaking', s = 190, st = '') => img('an-' + p, `width:${s}px;height:${s}px;flex:none;object-fit:contain;${st}`)
/** O pedaço de cada cena que mostra o personagem inteiro. */
const LADO = { 'c-gatopraia': '30% 50%', 'c-estrelas': '16% 50%', 'c-sapo2': '88% 50%' }
/** Em quadro deitado cabem o gato e a estrela. */
const deitado = (st) => { const m = /width:(\d+)px;height:(\d+)px/.exec(st) ?? /aspect-ratio:(\d+)\/(\d+)/.exec(st); return m && m[1] / m[2] >= 1.5 }
export const quadro = (n, st = '', pos) => `<span style="display:block;overflow:hidden;border-radius:22px;background:#dde5f0;${st}">${img(n, `display:block;width:100%;height:100%;object-fit:cover;${pos || /^c-/.test(n) ? 'object-position:' + (pos ?? (n === 'c-gatopraia' && deitado(st) ? '70% 50%' : LADO[n]) ?? '74% 50%') : ''}`)}</span>`
/** Zappy num círculo claro: para fundo colorido ou escuro */
export const zapc = (p = 'speaking', s = 130) => `<span style="display:grid;place-items:center;flex:none;width:${s}px;height:${s}px;border-radius:99px;background:#fff;box-shadow:0 5px 0 #0f1a3340">${zap(p, Math.round(s * .88))}</span>`
export const fala = (t, { p = 'speaking', s = 118, w = 820, x = '' } = {}) => `<div style="display:flex;align-items:center;gap:18px;max-width:${w}px;width:100%">${zap(p, s)}<div class="ba" style="flex:1;min-width:0;display:flex;align-items:center;gap:16px;padding:16px 16px 16px 26px"><p style="flex:1;min-width:0;font-weight:900;font-size:${s < 90 ? 20 : 24}px;line-height:1.28">${t}</p>${x}${ouvir(1)}</div></div>`
export const p = (t, s = 23, x = '') => `<p style="font-size:${s}px;font-weight:800;line-height:1.35;${x}">${t}</p>`
/* ── Páginas ── */
const ITENS = [['Início', 'house', 'azul'], ['Aprender', 'route', 'verde'], ['Criar', 'sparkles', 'roxo'], ['Mural', 'image', 'rosa'], ['Meu espaço', 'circle-user-round', 'laranja']]
const lig = 'background:#1b2540;color:#fff;box-shadow:inset 0 0 0 3px #6e9bff'
export const menu = (at) => `<nav aria-label="Menu" style="flex:none;width:276px;background:#121a30;padding:28px 18px 22px;display:flex;flex-direction:column;gap:8px"><a href="#" aria-label="Sistema Zero Kids" style="display:block;padding:4px 8px 24px">${img('logo', 'display:block;width:212px;height:auto')}</a>${ITENS.map(([n, i, c]) => `<a class="mi" href="#"${n === at ? ` aria-current="page" style="${lig}"` : ''}>${lad(i, c)}${n}</a>`).join('')}<div style="flex:1;min-height:40px"></div><a class="mi" href="#"${at === 'Me ajuda' ? ` aria-current="page" style="${lig}"` : ''}>${lad('circle-help', 'amarelo')}Me ajuda</a><a class="mi" href="#"${at === 'Recados' ? ` aria-current="page" style="${lig}"` : ''}>${lad('mail', '#3a4a75')}Recados</a><a href="#" style="display:flex;align-items:center;gap:14px;margin-top:10px;padding:12px;border-radius:22px;background:#1b2540;color:#fff">${img('rosto-debinha', 'width:52px;height:52px;border-radius:99px;flex:none')}<span class="d" style="font-size:25px">Debinha</span></a></nav>`
export const desk = (at, x, { gap = 30, pad = '40px 52px 64px' } = {}) => `<div class="tela" style="width:1440px;display:flex;min-height:900px">${menu(at)}<main style="flex:1;min-width:0;padding:${pad};display:flex;flex-direction:column;gap:${gap}px">${x}</main></div>`
/** O alto de toda página: Voltar, nome do lugar (ou a plaquinha, quando o lugar tem cor), Ouvir; apoios à direita. */
export const cab = (t, { vo, dir = '', ap = true, ts = 56, pl } = {}) => `<header style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">${vo ? voltar(vo) : ''}${pl || `<h1 class="d" style="font-size:${ts}px">${t}</h1>`}${ouvir()}<div style="margin-left:auto;display:flex;align-items:center;gap:14px">${dir}${ap ? apoios() : ''}</div></header>`
export const tit = (t, dir = '', s = 36) => `<div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap"><h2 class="d" style="font-size:${s}px">${t}</h2>${ouvir(1)}<div style="margin-left:auto">${dir}</div></div>`
export const topo = (w) => `<div style="display:flex;align-items:center;gap:12px;padding:12px ${w < 500 ? 16 : 28}px;background:#121a30">${img('logo', `width:${w < 500 ? 140 : 200}px;height:auto`)}<div style="margin-left:auto;display:flex;gap:10px"><a href="#" aria-label="Me ajuda">${lad('circle-help', 'amarelo', w < 500 ? 44 : 52)}</a><a href="#" aria-label="Recados">${lad('mail', '#3a4a75', w < 500 ? 44 : 52)}</a><a href="#" aria-label="Debinha">${img('rosto-debinha', `display:block;width:${w < 500 ? 44 : 52}px;height:${w < 500 ? 44 : 52}px;border-radius:99px`)}</a></div></div>`
export const barra = (at, w) => `<nav aria-label="Menu" style="display:flex;gap:${w < 500 ? 2 : 6}px;padding:10px ${w < 500 ? 6 : 12}px 14px;background:#121a30">${ITENS.map(([n, i, c]) => `<a href="#"${n === at ? ' aria-current="page"' : ''} style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 0;min-width:0;border-radius:18px;font-weight:900;font-size:${w < 500 ? 13 : 18}px;white-space:nowrap;color:#cbd4e8;${n === at ? lig : ''}">${lad(i, c, w < 500 ? 44 : 52)}${n}</a>`).join('')}</nav>`
export const movel = (at, w, x, { gap = 22 } = {}) => `<div class="tela" style="width:${w}px;display:flex;flex-direction:column;min-height:${w < 500 ? 844 : 1180}px">${topo(w)}<main style="flex:1;padding:${w < 500 ? '22px 16px 30px' : '32px 32px 44px'};display:flex;flex-direction:column;gap:${gap}px">${x}</main>${barra(at, w)}</div>`
const fig = (o, s) => o.an ? zap(o.an, s) : o.cena ? img(o.cena, `display:block;height:${Math.round(s * 1.35)}px;width:auto;max-width:100%;${/noite|brincar|ferias/.test(o.cena) ? 'border-radius:26px' : ''}`) : o.arte ? quadro(o.arte, `width:${Math.round(s * 1.5)}px;height:${Math.round(s * 1.12)}px;max-width:100%`) : o.i ? lad(o.i, o.c ?? 'cinza', Math.round(s * .72)) : ''
export const miolo = (o, w = 1440) => { const m = w < 500; return `${fig(o, o.s ?? (m ? 150 : 190))}<div style="display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap"><h2 class="d" style="font-size:${o.ts ?? (m ? 32 : 42)}px;text-align:center;text-wrap:balance">${o.t}</h2>${ouvir(m ? 1 : 0)}</div>${o.p ? p(o.p, m ? 20 : 24, 'text-align:center;text-wrap:balance;max-width:30ch;color:#46536e') : ''}${o.x ?? ''}${o.b ? `<div style="display:flex;gap:18px;flex-wrap:wrap;justify-content:center;${m ? 'flex-direction:column;width:100%' : ''}">${o.b}</div>` : ''}` }
/** Três larguras de janela, as da régua: 880, 1000 (larga) e 1240 (inteira). */
export const janela = (o, W = 1440) => `<div class="tela" style="width:${W}px;min-height:${W < 500 ? 844 : 900}px;display:grid;place-items:center;padding:${W < 500 ? '40px 14px' : '56px 24px'};background:#5d6880"><div role="dialog" aria-modal="true" style="position:relative;background:#fff;box-shadow:0 8px 0 #26324c;max-width:100%;width:${W < 500 ? '100%' : ((o.w ?? 880) <= 986 ? 880 : o.w <= 1200 ? 1000 : 1240) + 'px'};border-radius:36px;padding:${W < 500 ? '34px 20px 26px' : '44px 48px 42px'};display:flex;flex-direction:column;align-items:center;gap:24px">${o.fecha === false ? '' : `<span style="position:absolute;top:22px;right:22px">${fechar()}</span>`}${o.livre ?? miolo(o, W)}</div></div>`
export const cartao = (o) => `<section class="carta" style="flex:1;min-height:520px;padding:52px 40px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px">${miolo(o)}</section>`
export const P = []
export const pr = (arq, titulo, pag, w, html, nota) => P.push({ arq, titulo, pag, w, html, nota })
/** janela no meio da tela */
export const J = (pag, arq, titulo, o) => pr(arq, titulo, pag, o.W ?? 1440, janela(o, o.W), o.nota)
/** página com um cartão grande no meio: vazio, erro, fechado */
export const V = (pag, arq, titulo, at, topo, o) => pr(arq, titulo, pag, 1440, desk(at, topo + cartao(o)), o.nota)
/** tela cheia, sem menu */
export const cheia = (pag, arq, titulo, fundo, x, W = 1440, nota) => pr(arq, titulo, pag, W, `<div class="tela" style="position:relative;width:${W}px;min-height:${W < 500 ? 844 : W < 900 ? 1180 : 900}px;background:${fundo};display:flex;flex-direction:column">${x}</div>`, nota)
export const grade = (n, x, g = 24) => `<ul style="display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:${g}px">${x}</ul>`
/** cartão que abre: a arte manda, o nome embaixo, Ouvir ao lado */
export const cria = (n, a, { t, c = 'azul', m = 1, x = '' } = {}) => `<li class="carta" style="padding:12px;display:flex;flex-direction:column;gap:12px;min-width:0"><a href="#" aria-label="Abrir ${n}" style="display:block;position:relative">${quadro(a, 'aspect-ratio:4/3')}${t ? `<span class="pi" style="position:absolute;left:10px;top:10px;min-height:38px;padding:0 14px;font-size:16px;background:${COR[c][0]};color:#fff;box-shadow:0 0 0 3px #fff">${t}</span>` : ''}</a><div style="display:flex;align-items:center;gap:10px;padding:0 2px 6px 8px"><h3 class="d" style="flex:1;min-width:0;font-size:24px">${n}</h3>${m ? ouvir(1) + `<button type="button" class="qd" style="width:56px;height:56px;border-radius:18px" aria-label="Mais sobre ${n}">${ic('ellipsis', 28, 3.2)}</button>` : x || ouvir(1)}</div></li>`
/** bloco colorido grande que leva a um lugar */
export const bloco = (c, t, arte, { h = 250, s = '', lock } = {}) => `<li><a href="#" class="bl" style="--c:${lock ? '#5b6785' : COR[c][0]};--g:${lock ? '#3d4763' : COR[c][1]};display:flex;flex-direction:column;min-height:${h}px;height:100%;padding:22px 24px 24px;gap:14px"><span style="flex:1;display:grid;place-items:center">${arte}</span><span style="display:flex;align-items:center;gap:12px"><span style="flex:1"><span class="d" style="display:block;font-size:31px">${t}</span>${s ? `<span style="font-size:19px">${s}</span>` : ''}</span>${lad(lock ? 'users' : 'pointer', 'branco', 56)}</span></a></li>`
export const caixa = (x, s = 118) => `<span style="display:grid;place-items:center;width:${s}px;height:${s}px;border-radius:28px;background:#fff">${x}</span>`
export const campo = (lab, val, { erro, ph = '' } = {}) => `<label style="display:flex;flex-direction:column;gap:12px;width:100%;font-weight:900;font-size:22px"><span>${lab}</span><span style="display:flex;gap:14px;flex-wrap:wrap"><input value="${val}" placeholder="${ph}" style="flex:1 1 220px;min-width:0;height:80px;border:0;border-radius:22px;padding:0 24px;font:900 30px Nunito,sans-serif;color:#0f1a33;box-shadow:inset 0 0 0 ${erro ? '5px #b55a00' : '3px #b9c6d9'};background:#fff">${falar({ st: 'min-height:80px' })}</span></label>`
export const fig3 = (its, n = its.length) => `<div role="group" style="display:grid;grid-template-columns:repeat(${n},minmax(0,1fr));gap:18px;width:100%">${its.map(([a, t, on]) => `<button type="button" aria-pressed="${!!on}" class="carta" style="border:0;padding:16px 12px 18px;display:flex;flex-direction:column;align-items:center;gap:12px;font-weight:900;font-size:21px;color:#0f1a33;${on ? 'box-shadow:0 0 0 5px #1b5cf3,0 6px 0 5px #1343b8;background:#eef3ff' : ''}">${a}<span>${t}</span></button>`).join('')}</div>`
/** As peças do design system, para as telas que já usam elas (a trilha). */
const so = (t) => t.split('\n').filter((l) => !l.startsWith('[') || l.includes('"faisca"')).join('\n')
const PADRAO = `\n:root{--sz-action:#1b5cf3;--sz-action-step:#1343b8;--sz-line:#d6deea;--sz-card-step:#b9c6d9}\n${so(coresCSS())}\n${so(medidasCSS())}\n${PECAS.slice(PECAS.indexOf('.fx{'))}`
/** Tudo o que é da trilha vem do design system. */
export const T = trilhaCom((n, st) => img(n, st))
export const fx = (x, st = '') => `<div class="fx" data-band="faisca" style="${st}">${x}</div>`
export const doc = (b, h) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${b.titulo}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&amp;family=Nunito:wght@700;800;900&amp;display=swap" rel="stylesheet">
<style>
${CSS}${/class="fx"|var\(--sz/.test(b.html) ? PADRAO : ''}
</style>
</helmet>
${b.html}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${b.w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {} }
}
</script>
</body>
</html>
`
