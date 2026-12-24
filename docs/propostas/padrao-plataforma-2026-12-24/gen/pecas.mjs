/** As peças da plataforma, uma para cada função. A mesma peça serve às sete faixas: quem muda o tamanho é a régua.
    Uso: tela('explorador', html). Dentro dela, as peças não perguntam a faixa. */
import { readFileSync } from 'node:fs'
import { FAIXAS, REGUA, SUPERFICIES, CORES, ESTADOS, med } from './faixas.mjs'
const FAI = new URL('../../faisca-uniformizacao-2026-12-24/', import.meta.url)
const I = JSON.parse(readFileSync(new URL('gen/icones.json', FAI), 'utf8'))
export const CHEIOS = ['play', 'star']
/** tamanho s em px, ou nada para o ícone do botão da faixa */
export const ic = (n, s, w = 2.6, st = '') => { if (!I[n]) throw Error('icone ' + n); const t = s ? `width:${s}${typeof s === 'number' ? 'px' : ''};height:${s}${typeof s === 'number' ? 'px' : ''}` : ''; return `<svg class="ic" viewBox="0 0 24 24" fill="${CHEIOS.includes(n) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${t || st ? ` style="${st}${t}"` : ''}>${I[n].replace(/<(\w+)([^>]*?)\/>/g, '<$1$2></$1>')}</svg>` }
const px = (v) => v ? v + 'px' : '0px'
/** As medidas de cada faixa. ref: escreve var(--token, valor), para o design system mandar. */
export const nomeToken = (k, id) => `${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}-${id}`
export const medidasCSS = (ref) => FAIXAS.map((f, n) => `[data-band="${f.id}"]{${Object.entries(REGUA).map(([k, [v, , a]]) => `${v}:${ref ? `var(--${nomeToken(k, f.id)},${px(a[n])})` : px(a[n])}`).join(';')};--fx-familia:${n === 6 ? 'Nunito' : "'Baloo 2'"},'Trebuchet MS',sans-serif;--fx-sombra:${n === 6 ? '0 1px 2px rgb(16 24 40/.08)' : '0 0 0 transparent'}}`).join('\n')
/** As cores, para quem usa as peças fora do design system. */
export const coresCSS = () => `.fx{--sz-action:var(--cor-azul);--sz-action-step:var(--cor-azul-degrau);${Object.entries(CORES).map(([n, [a, b]]) => `--cor-${n}:${a};--cor-${n}-degrau:${b}`).join(';')};${Object.entries(ESTADOS).map(([n, [a]]) => `--${n}:${a}`).join(';')}}\n` + FAIXAS.map((f, n) => `[data-band="${f.id}"]{${SUPERFICIES.map((s) => `--${s.nome}:${s.v[n < 5 ? 0 : n - 4]}`).join(';')}}`).join('\n')
export const PECAS = `*{box-sizing:border-box}body{margin:0}
.fx{font-family:Nunito,'Trebuchet MS',sans-serif;font-weight:800;font-size:var(--fx-texto);line-height:1.35;color:var(--sz-ink);background:var(--sz-ground)}
.fx :is(p,h1,h2,h3,ul,ol,figure){margin:0;padding:0}.fx :is(ul,ol){list-style:none}.fx button,.fx input,.fx textarea{font-family:inherit}.fx button{cursor:pointer}.fx a{color:inherit;text-decoration:none}
.fx .ic{width:var(--fx-icone);height:var(--fx-icone);flex:none}
.fx .d{font-family:var(--fx-familia);font-weight:800;letter-spacing:-.01em;line-height:1.1}
.fx .t1{font-size:var(--fx-titulo)}.fx .t2{font-size:var(--fx-secao)}.fx .t3{font-size:var(--fx-cartao)}.fx .mu{color:var(--sz-ink-muted);font-size:var(--fx-apoio)}
.fx .carta,.fx .bt.b,.fx .qd,.fx .ou,.fx .ba{background:var(--sz-surface);box-shadow:0 0 0 var(--fx-contorno) var(--sz-line),0 var(--fx-relevo) 0 var(--fx-contorno) var(--sz-card-step),var(--fx-sombra)}
.fx .carta{border-radius:var(--fx-raio-carta)}
.fx .bt{display:inline-flex;align-items:center;justify-content:center;gap:calc(var(--fx-icone)*.42);min-height:var(--fx-toque);padding:0 calc(var(--fx-toque)*.4);border:0;border-radius:var(--fx-raio);font-weight:900;font-size:var(--fx-letra);line-height:1.1;text-align:center;background:var(--c);color:var(--t,#fff);box-shadow:0 var(--fx-relevo) 0 var(--g),var(--fx-sombra)}
.fx .bt.g{min-height:var(--fx-toque-g);padding:0 calc(var(--fx-toque-g)*.45);font-size:var(--fx-letra-g);border-radius:calc(var(--fx-raio) + 3px)}
.fx .bt.b{color:var(--sz-action)}.fx .bt.k{color:var(--sz-ink);padding-left:calc(var(--fx-toque)*.18)}
.fx .bt.cheio{width:100%}
.fx .bt.apertado,.fx .qd.apertado{transform:translateY(max(var(--fx-relevo),1px));box-shadow:0 0 0 var(--fx-contorno) var(--g,var(--sz-line))}
.fx .foco{outline:3px solid var(--sz-ink);outline-offset:4px}
.fx .bt.desligado{background:var(--sz-ground-alt);color:var(--sz-ink-muted);box-shadow:none}
.fx .qd{display:grid;place-items:center;flex:none;width:var(--fx-toque);height:var(--fx-toque);border:0;border-radius:var(--fx-raio);color:var(--sz-ink)}
.fx .qd .ic{width:calc(var(--fx-toque)*.46);height:calc(var(--fx-toque)*.46)}
.fx .ou{display:inline-flex;align-items:center;justify-content:center;gap:.45em;flex:none;min-height:var(--fx-ouvir);padding:0 calc(var(--fx-ouvir)*.36);border:0;border-radius:99px;color:var(--sz-action);font-weight:900;font-size:calc(var(--fx-letra)*.92)}
.fx .ou.r{width:var(--fx-ouvir);padding:0}
.fx .la{display:grid;place-items:center;flex:none;width:var(--l,var(--fx-ladrilho));height:var(--l,var(--fx-ladrilho));border-radius:calc(var(--l,var(--fx-ladrilho))*.3);background:var(--c);color:var(--t,#fff);box-shadow:inset 0 calc(var(--fx-relevo)*-.8) 0 rgb(0 0 0/.18)}
.fx .la .ic{width:56%;height:56%}
.fx .pi{display:inline-flex;align-items:center;gap:.4em;min-height:calc(var(--fx-ouvir)*.8);padding:0 .9em;border-radius:99px;font-weight:900;font-size:var(--fx-apoio);white-space:nowrap}
.fx .pi .ic{width:1.25em;height:1.25em}
.fx .ba{position:relative;border-radius:calc(var(--fx-raio) + 2px)}
.fx .ba::before{content:"";position:absolute;left:-11px;top:50%;margin-top:-11px;width:22px;height:22px;background:inherit;transform:rotate(45deg);box-shadow:calc(var(--fx-contorno)*-1) var(--fx-contorno) 0 0 var(--sz-line)}
.fx .ba.cima::before{left:36px;top:-11px;margin-top:0;box-shadow:calc(var(--fx-contorno)*-1) calc(var(--fx-contorno)*-1) 0 0 var(--sz-line)}
.fx .abas{display:inline-flex;gap:4px;padding:6px 6px calc(6px + var(--fx-relevo)*.6);border-radius:calc(var(--fx-raio) + 6px);background:var(--sz-surface);box-shadow:0 0 0 var(--fx-contorno) var(--sz-line),0 var(--fx-relevo) 0 var(--fx-contorno) var(--sz-card-step)}
.fx .flutua{animation:flutua 4s ease-in-out infinite}
@keyframes flutua{50%{transform:translateY(-6%)}}
.fx .abas button{display:flex;align-items:center;gap:.4em;min-height:calc(var(--fx-ouvir) - 6px);padding:0 1em;border:0;border-radius:calc(var(--fx-raio) - 2px);background:transparent;color:var(--sz-ink);font-weight:900;font-size:calc(var(--fx-letra)*.92);white-space:nowrap}
.fx .abas button[aria-pressed=true]{background:var(--sz-action);color:#fff;box-shadow:0 calc(var(--fx-relevo)*.6) 0 var(--sz-action-step)}
.fx .escolhido{background:var(--acao-suave)!important;box-shadow:0 0 0 calc(var(--fx-contorno) + 2px) var(--sz-action),0 var(--fx-relevo) 0 calc(var(--fx-contorno) + 2px) var(--sz-action-step)!important}
.fx .cb{position:relative;display:inline-block;background:var(--sz-surface);color:var(--sz-action);font-weight:900;font-size:var(--fx-letra);line-height:1.1;padding:.5em .9em;border-radius:calc(var(--fx-raio)*.8);box-shadow:0 0 0 var(--fx-contorno) var(--sz-line),0 var(--fx-relevo) 0 var(--fx-contorno) var(--sz-card-step),var(--fx-sombra)}
.fx .linha{display:flex;align-items:center;gap:calc(var(--fx-icone)*.6)}.fx .solto{margin-left:auto}
.fx .campo{display:flex;flex-direction:column;gap:.45em;font-weight:900;font-size:var(--fx-letra)}
.fx .campo input{min-height:var(--fx-toque);width:100%;border:0;border-radius:var(--fx-raio);padding:0 1em;background:var(--sz-surface);color:var(--sz-ink);font-weight:800;font-size:max(16px,var(--fx-letra));box-shadow:inset 0 0 0 max(var(--fx-contorno),1.5px) var(--campo,#8494ad)}
.fx .chave{position:relative;flex:none;width:calc(var(--fx-toque)*1.42);height:calc(var(--fx-toque)*.8);border:0;border-radius:99px;background:#6b7a96}
.fx .chave::after{content:"";position:absolute;top:5px;bottom:5px;left:5px;aspect-ratio:1;border-radius:99px;background:#fff}
.fx .chave[aria-checked=true]{background:var(--cor-verde)}.fx .chave[aria-checked=true]::after{left:auto;right:5px}
.fx .menu{display:flex;flex-direction:column;gap:calc(var(--fx-vao)*.22);width:var(--fx-menu);padding:22px 16px;background:var(--menu);color:var(--menu-texto)}
.fx .menu a{display:flex;align-items:center;gap:calc(var(--fx-ladrilho)*.32);min-height:var(--fx-toque);padding:0 10px;border-radius:var(--fx-raio);font-size:var(--fx-texto)}
.fx .menu a[aria-current]{background:var(--menu-ativo);color:var(--menu-texto-ativo);box-shadow:inset 0 0 0 calc(var(--fx-contorno) + .5px) var(--menu-marca)}
@media (prefers-reduced-motion:reduce){.fx *{animation:none!important;transition:none!important}}`
/* ── html das peças ── */
export const claro = (c) => c === 'amarelo' || c === 'branco'
const cor = (c) => c === 'branco' ? '--c:#fff;--g:var(--sz-card-step);--t:var(--sz-ink)' : `--c:var(--cor-${c});--g:var(--cor-${c}-degrau);--t:${claro(c) ? '#0f1a33' : '#fff'}`
export const lad = (i, c, s) => `<span class="la" style="${c[0] === '#' ? '--c:' + c : cor(c)}${s ? `;--l:${typeof s === 'number' ? s + 'px' : s}` : ''}">${ic(i)}</span>`
export const botao = (c, i, t, { g, e = '', cheio, fim } = {}) => { const pi = i ? ic(i, 0, 3) : ''; return `<button type="button" class="bt${c === 'branco' ? ' b' : ''}${g ? ' g' : ''}${cheio ? ' cheio' : ''} ${e}"${c === 'branco' ? '' : ` style="${cor(c)}"`}${e.includes('desligado') ? ' disabled' : ''}>${fim ? '' : pi}<span>${t}</span>${fim ? pi : ''}</button>` }
export const seguir = (t = 'Continuar', x = {}) => botao('amarelo', x.i ?? 'play', t, { g: 1, ...x })
export const confirmar = (t = 'Conferir', x = {}) => botao('verde', x.i ?? 'check', t, { g: 1, ...x })
export const proxima = (t = 'Próxima parte', x = {}) => botao('verde', 'arrow-right', t, { fim: 1, ...x })
export const denovo = (x = {}) => botao('azul', 'refresh-cw', x.t ?? 'Tentar de novo', x)
export const adulto = (x = {}) => botao('noite', 'users', x.t ?? 'Chamar um adulto', x)
export const outro = (t, i, x = {}) => botao('branco', i, t, x)
export const figura = (i, c, t, x = {}) => `<button type="button" class="bt b k${x.g ? ' g' : ''}">${lad(i, c, x.g ? 'calc(var(--fx-toque-g)*.62)' : 'calc(var(--fx-toque)*.64)')}<span>${t}</span></button>`
export const dica = (x) => figura('lightbulb', 'amarelo', 'Dica', x)
export const recomecar = (x) => figura('rotate-ccw', 'cinza', 'Recomeçar', x)
export const ajuda = (t = 'Me ajuda', x) => figura('circle-help', 'amarelo', t, x)
export const tirar = (t = 'Tirar', x) => figura('trash-2', 'vermelho', t, x)
export const desfazer = (x) => figura('undo-2', 'cinza', 'Desfazer', x)
export const voltar = (l = 'Voltar', e = '') => `<a href="#" class="qd ${e}" aria-label="${l}">${ic('arrow-left', 0, 3)}</a>`
export const fechar = (l = 'Fechar', e = '') => `<button type="button" class="qd ${e}" aria-label="${l}">${ic('x', 0, 3)}</button>`
export const ouvir = (r) => `<button type="button" class="ou${r ? ' r' : ''}"${r ? ' aria-label="Ouvir"' : ''}>${ic('volume-2')}${r ? '' : 'Ouvir'}</button>`
/** O Ouvir de cada faixa: com a palavra até o Explorador, só o desenho até o Inventor, depois só com o apoio ligado. */
export const ouvirDa = (f) => { const n = FAIXAS.findIndex((x) => x.id === f); return n < 2 ? ouvir() : n < 4 ? ouvir(1) : '' }
export const abas = (its) => `<div role="group" class="abas">${its.map(([t, i, on]) => `<button type="button" aria-pressed="${!!on}">${i ? ic(i, '1.15em') : ''}${t}</button>`).join('')}</div>`
export const selo = (t, bg, fg, i) => `<span class="pi" style="background:${bg};color:${fg}">${i ? ic(i, 0, 3) : ''}${t}</span>`
export const guardado = (t = 'Guardado') => `<span role="status">${selo(t, 'var(--guardado-suave)', 'var(--guardado-texto)', 'check')}</span>`
export const estrelas = (f, n = 3, s = '1.6em') => `<span role="img" aria-label="${f} de ${n} estrelas" style="display:inline-flex;gap:3px">${Array.from({ length: n }, (_, i) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="width:${s};height:${s};color:${i < f ? 'var(--cor-amarelo-degrau)' : 'var(--estrela-vazia)'}" fill="${i < f ? 'var(--estrela)' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">${I.star}</svg>`).join('')}</span>`
/** arte: função que devolve o <img> de cada lugar (canvas ou design system). */
export const balao = (t, { zap = '', r = '', cima, bg } = {}) => `<div class="linha" style="gap:18px;${cima ? 'flex-direction:column;align-items:flex-start;gap:14px' : ''}">${zap}<div class="ba${cima ? ' cima' : ''}" style="${bg ? `background:${bg};` : ''}padding:.7em .8em .7em 1.1em;display:flex;align-items:center;gap:.7em;${cima ? '' : 'min-width:0'}"><p style="font-weight:900;font-size:calc(var(--fx-texto)*1.1);line-height:1.28">${t}</p>${r}</div></div>`
export const campo = (rot, val, { erro, ph = '', aj = '' } = {}) => `<label class="campo"><span>${rot}</span><input value="${val}" placeholder="${ph}"${erro ? ' aria-invalid="true" style="--campo:#b55a00"' : ''}>${aj ? `<span class="mu" style="font-weight:800${erro ? ';color:#8a4400' : ''}">${aj}</span>` : ''}</label>`
export const tela = (f, x, st = '') => `<div class="fx" data-band="${f}" data-theme="${['visionario', 'realizador'].includes(f) ? f : 'jovens'}" style="${st}">${x}</div>`
export { med }
