/** Peças da proposta de Digitação e da Oficina de Ideias. A moldura é a do padrão (barra, balão, palco e pé); aqui entra só o que os dois programas têm de próprio.
    Os três lugares usam o MESMO miolo: biblioteca = bib(), aula = naAula(), Meu Computador = noPc(). */
import { readFileSync } from 'node:fs'
import * as PC from '../../computador-das-atividades-2026-12-28/gen/pc.mjs'
import { peDaAula } from '../../padrao-plataforma-2026-12-24/gen/aula.mjs'
export * from '../../computador-das-atividades-2026-12-28/gen/pc.mjs'
const { T, J, K, V, cel, alto, desde, ate, ic, zap, estrelas, seguir, confirmar, denovo, outro, APP } = PC
const ler = (n) => JSON.parse(readFileSync(new URL(n, import.meta.url), 'utf8')), MAIS = ler('icones-mais.json')
export const ARTE = ler('arte.json'), TX = ler('textos.json')
/** Ícone do padrão ou dos que faltavam. */
export const ix = (i, s = 0, w = 2.6, st = '') => MAIS[i] ? ic('circle', s, w, st).replace(/(<svg class="ic"[^>]*>)[\s\S]*?<\/svg>/, (_, a) => `${a}${MAIS[i]}</svg>`) : PC.ix(i, s, w, st)
export const com = (h, i, w) => h.replace(/<svg class="ic"[\s\S]*?<\/svg>/, (a) => { const st = a.match(/style="([^"]*)"/)?.[1] ?? ''; return ix(i, 0, w ?? 2.6, st) })
export const tile = (i, c, s) => com(PC.lad('circle', c, s), i)
T.MATERIA.dig = ['Digitação', 'azul']; T.MATERIA.ofi = ['Oficina de Ideias', 'laranja']
APP.dig = ['Digitação', 'keyboard', 'azul']; APP.ofi = ['Oficina de Ideias', 'lightbulb', 'laranja']
const BG = { dica: '#fff6d9', certo: 'var(--certo-suave)', quase: 'var(--quase-suave)' }, POSE = { dica: 'thinking', certo: 'celebrating', quase: 'thinking' }
/** Frase principal e, embaixo, a segunda. Na Faísca, uma frase só. */
const cola = (t) => t.replace(/([A-ZÇ]) e ([A-ZÇ])(?=[\s.,]|$)/g, '$1&nbsp;e&nbsp;$2')
export const dito = (t0) => { const t = Array.isArray(t0) ? t0.map(cola) : cola(t0); return Array.isArray(t) ? (t[1] ? `${t[0]}<br><span style="font-weight:800;font-size:var(--fx-texto)">${t[1]}</span>` : t[0]) : t }
export const sq = (t) => J.junto(`>${t}<`).slice(1, -1)
/* ── o pé, com os mesmos botões nos três lugares ── */
const botDica = (f, st) => st === 'dica' ? T.dica().replace('class="bt', 'class="escolhido bt') : st === 'certo' ? T.dica().replace('class="bt', 'disabled class="desligado bt') : T.dica()
const refazer = () => com(outro('Fazer de novo', 'rotate-ccw'), 'rotate-ccw')
/** st: '', 'dica', 'quase', 'certo', 'fim'. A ação é sempre uma: Conferir, Tentar de novo ou o próximo passo. */
export const acao = (f, st, o = {}) => st === 'certo' ? confirmar(o.prox ?? 'Próxima rodada', { i: 'arrow-right' }) : st === 'quase' && !o.semNovo ? denovo({ g: 1 }) : o.auto ? '' : o.off ? confirmar('Conferir').replace('class="bt', 'disabled class="desligado bt') : confirmar('Conferir')
export const botoes = (f, w, st, o = {}) => [botDica(f, st), w < 900 && o.ver !== 0 ? outro(ate(f, 'explorador') ? 'Ver como' : 'Exemplo', 'eye') : '', st === 'certo' ? refazer() : T.recomecar(), o.des && desde(f, 'construtor') && st !== 'certo' ? outro('Desfazer', 'undo-2') : ''].filter(Boolean).join('')
const quieto = (f, w) => `<span class="mu" style="font-weight:900;display:flex;align-items:center;gap:.5em;text-align:left">${ix('keyboard', '1.4em')}${V(f, { faisca: 'Confere sozinho', construtor: 'Confere sozinho no fim da frase' })}</span>`
/** Pé da biblioteca e da janela do computador. */
export const pe = (f, w, st, o = {}) => { const a = acao(f, st, o) || quieto(f, w)
  return cel(w) ? `<footer style="display:grid;gap:12px;padding:12px 14px;background:var(--sz-surface);box-shadow:0 -2px 0 var(--sz-line);position:relative">${juntinho(f, botoes(f, w, st, o))}<div class="cheios" style="display:grid">${a.includes('<button') ? a.replace('class="bt', 'class="cheio bt').replace('class="desligado bt', 'class="cheio desligado bt') : `<div style="display:grid;place-items:center;min-height:44px">${a}</div>`}</div></footer>`
    : `<footer style="display:flex;align-items:center;gap:calc(var(--fx-vao)*.5);flex-wrap:wrap;padding:calc(var(--fx-vao)*.5) calc(var(--fx-vao)*.8);background:var(--sz-surface);box-shadow:0 -2px 0 var(--sz-line);position:relative">${botoes(f, w, st, o)}<span class="solto linha" style="min-height:var(--fx-toque-g)">${a}</span></footer>` }
/** No celular, os botões de apoio viram desenho com a palavra embaixo, todos do mesmo tamanho. */
const juntinho = (f, h) => `<div style="display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px">${(h.match(/<button[\s\S]*?<\/button>/g) ?? []).map((b) => { const t = b.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').trim(), i = b.match(/<svg[\s\S]*?<\/svg>/)?.[0].replace(/style="[^"]*"/, 'style="width:24px;height:24px"') ?? '', off = /disabled/.test(b), on = /escolhido/.test(b); return `<button type="button"${off ? ' disabled' : ''}${on ? ' aria-pressed="true"' : ''} class="carta${on ? ' escolhido' : ''}" style="border:0;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:62px;padding:4px 2px;border-radius:16px;color:${off ? 'var(--sz-ink-muted)' : 'var(--sz-ink)'};font-weight:900;font-size:14px;line-height:1.1;${off ? 'box-shadow:none;background:var(--sz-ground-alt)' : ''}"><span style="color:${off ? 'inherit' : 'var(--sz-action)'};line-height:0">${i}</span>${t}</button>` }).join('')}</div>`
/* ── 1. biblioteca ── */
/** b = { t título, m 'dig'|'ofi', nv, fala, st, est, k, x miolo(w), auto, prox, des } */
export const bib = (f, w, b) => J.junto(T.umOuvir(T.pagina(f, 'Aprender', w, J.barra(f, { t: b.t, m: b.m, nv: b.nv ?? 'Básico', et: 1 }, w, { est: b.est ?? 0, k: b.k ?? 1, dir: w > 900 ? outro(ate(f, 'explorador') ? 'Ver como' : 'Ver exemplo', 'eye') : '' }) + J.corpo(w, T.fala(f, dito(b.fala), { p: b.pose ?? POSE[b.st] ?? 'speaking', bg: BG[b.st] ?? '', r: desde(f, 'arquiteto') ? T.ouvir(1) : '', largo: 1 }) + b.x(w)) + (b.pe ?? pe(f, w, b.st, b)), { pad: '0', g: 0 })))
/* ── 2. aula ── */
/** No celular, o botão perde só a folga dos lados, para a fileira caber. */
const aperta = (w, h, st = '') => cel(w) ? h.replace(/class="([^"]*\bbt\b[^"]*)"( style=")?/g, (_, k, s) => `class="${k}" style="padding-inline:.6em;${st};${s ? '' : '"'}`) : h
/** O alto do bloco, igual ao de toda atividade da aula: a tarja verde “Faça você”, o nome e Expandir (Reduzir, na tela toda). */
const topoBloco = (f, w, nome, i, c, cheia) => `<div class="linha" style="gap:${cel(w) ? 8 : 12}px;min-height:44px"><span class="pi" style="background:var(--cor-verde);color:#fff;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap">${ix('hand', 0, 2.8)}Faça você</span>${cel(w) ? '' : `<b class="d t3">${nome}</b>`}<span class="solto">${aperta(w, com(outro(cheia ? 'Reduzir' : 'Expandir', 'circle'), cheia ? 'minimize-2' : 'maximize-2'), 'gap:.4em;font-size:var(--fx-apoio);min-height:48px')}</span></div>`
/** Os controles da atividade moram no cartão dela, numa fileira só, no centro, como nas outras atividades da aula: a aula pode ter outros blocos, e cada um recomeça só o seu. No fim fica Fazer de novo, e o verde passa a ser o do pé da aula. */
const controles = (f, w, b) => { const fim = b.st === 'certo', a = fim ? '' : acao(f, b.st, b) || quieto(f, w)
  const x = fim ? refazer() : aperta(w, botoes(f, 1440, b.st, { ...b, ver: 0 }), f === 'faisca' ? 'gap:.4em' : '') + a
  return b.cheia ? T.pe('', x, w).replace('<span class="solto linha">', '<span class="linha" style="flex:1;justify-content:center;flex-wrap:wrap;gap:calc(var(--fx-vao)*.5)">') : `<div role="group" aria-label="Botões da atividade" style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:${cel(w) ? '12px 10px' : 'calc(var(--fx-vao)*.5)'}">${x}</div>` }
/** Na aula, no computador, a cena fica mais baixa: o cartão, os controles e o pé da aula cabem juntos na tela. */
const baixinho = (f, h) => h.replace('min-height:470px', `min-height:${V(f, { faisca: 370, explorador: 390, construtor: 400 })}px`).replace('minmax(0,1.35fr)', V(f, { faisca: 'minmax(0,1fr)', construtor: 'minmax(0,1.08fr)' }))
/** Um bloco “Faça você”: o cartão com o nome, o balão, a atividade e os controles dela. Ampliado, ocupa a tela e o cartão sai. */
const blocoFaca = (f, w, b) => { const cheio = b.cheia
  const x = `${topoBloco(f, w, b.nome, b.ic, b.cor, cheio)}${T.fala(f, dito(b.fala), { p: b.pose ?? POSE[b.st] ?? 'speaking', bg: BG[b.st] ?? (cheio ? '' : 'var(--sz-ground)'), r: desde(f, 'arquiteto') ? T.ouvir(1) : '', largo: 1 })}${cheio || w < 900 ? b.x(w) : baixinho(f, b.x(w))}`
  return cheio ? `<div style="flex:1;display:flex;flex-direction:column;gap:calc(var(--fx-vao)*.5)">${x}</div>` : `<section class="carta" aria-label="Faça você: ${b.nome}" style="flex:1;display:flex;flex-direction:column;gap:calc(var(--fx-vao)*.5);padding:${cel(w) ? '12px 10px 14px;margin:0 -8px' : `calc(var(--fx-vao)*${ate(f, 'explorador') ? .42 : .65})${ate(f, 'explorador') && w > 900 ? ';gap:calc(var(--fx-vao)*.4)' : ''}`}">${x}${controles(f, w, b)}</section>` }
/** A moldura da aula do padrão (t7-aula): a alça do menu, a alça da lista de aulas, as partes no alto e o pé. */
const lado = (w) => cel(w) ? 16 : w < 900 ? 28 : 60
const alcaLista = `<button type="button" aria-label="Mostrar lista de aulas" style="position:absolute;right:0;top:118px;z-index:3;display:grid;place-items:center;width:32px;height:56px;border:0;border-radius:16px 0 0 16px;background:var(--sz-surface);color:var(--sz-ink);box-shadow:0 0 0 2px var(--sz-line)">${ic('panel-right', 20)}</button>`
/** O pé é o da aula, igual ao de toda parte: Anterior, o que falta, a ajuda e Próxima parte, que acende quando todos os blocos da parte terminam. */
const peNaAula = (f, w, fim, n) => peDaAula({ anterior: cel(w) ? T.voltar('Parte anterior') : T.outro('Anterior', 'arrow-left'), caminho: T.faltaNoPe(f, w, { passos: ['faca'], agora: fim ? undefined : 'faca', frase: fim ? undefined : n > 1 ? 'Termine as atividades desta parte.' : 'Termine a atividade.' }), ajuda: T.ajudaNoPe(f, w), seguir: T.botao('verde', 'arrow-right', 'Próxima parte', { fim: 1, e: fim ? '' : 'desligado' }), duas: w < 900, pad: `${lado(w)}px` })
export const naAula = (f, w, bs) => { const l = [bs].flat(), b = l[0], fim = l.every((x) => x.st === 'certo'), miolo = l.map((x) => blocoFaca(f, w, x)).join('')
  if (b.cheia) return J.junto(T.umOuvir(T.raiz(f, w, `<main style="flex:1;display:flex;flex-direction:column;padding:16px ${cel(w) ? 14 : 28}px 20px">${miolo}</main>${controles(f, w, b)}`, 'display:flex;flex-direction:column')))
  const topo = T.topoAula(f, { aula: b.aula, k: 3, tot: 5 }, w).replace('max-width:1180px', 'max-width:none').replace(/padding:([^;"]+?) (16|40)px/, `padding:$1 ${lado(w)}px`)
  return J.junto(T.umOuvir(T.raiz(f, w, `${w < 900 ? '' : T.alca(f) + alcaLista}${topo}<main style="flex:1;width:100%;max-width:1180px;margin:0 auto;padding:0 ${cel(w) ? 16 : w < 900 ? 28 : 40}px ${w < 900 ? 32 : 24}px;display:flex;flex-direction:column;gap:var(--fx-vao)">${miolo}</main>${peNaAula(f, w, fim, l.length)}`, 'display:flex;flex-direction:column'))) }
/* ── 3. Meu Computador, uso livre ── */
export const noPc = (f, w, b) => { const c = cel(w)
  const dentro = b.solo ? b.x(w) : `${b.fala ? T.fala(f, dito(b.fala), { p: b.pose ?? POSE[b.st] ?? 'speaking', bg: BG[b.st] ?? 'var(--sz-ground)', r: desde(f, 'arquiteto') ? T.ouvir(1) : '', largo: 1 }).replaceAll('var(--fx-zappy)', c ? '56px' : 'calc(var(--fx-zappy)*.8)') : ''}${b.x(c ? 390 : w)}`
  const j = PC.jan(f, w, { a: b.m, cab: b.cab ?? '', x: dentro, foco: 1, st: 'min-height:0;' }).replace(/<\/section>$/, (b.semPe ? '' : pe(f, w, b.st, { ...b, ver: 0 })) + '</section>')
  const x = `<div style="flex:1;display:flex;flex-direction:column;gap:12px;padding:${c ? '10px 8px 14px' : '10px calc(var(--fx-vao)*.8) 14px'}">${c ? '' : `<div class="linha" style="gap:14px">${T.voltar ? T.voltar('Voltar') : ''}<h1 class="d t3">Meu Computador</h1></div>`}${PC.pc(f, w, { ab: [b.m], at: b.m, semPe: 1, x: j, pad: c ? '4px' : undefined })}</div>`
  const y = T.pagina(f, 'Criar', w, x, { pad: '0', g: 0 })
  /* no celular, o nome do programa fica numa linha só na barra do computador */
  return J.junto(c ? y.replace(/(<button type="button" aria-current="true" aria-label="Oficina de Ideias" style="[^"]*)"/g, '$1;white-space:nowrap;font-size:15px;padding-right:.5em"') : y) }
/* ── peças pequenas ── */
export const pil = (i, r, v, cor = 'var(--sz-action)') => `<span class="linha" style="gap:.45em;white-space:nowrap;font-size:var(--fx-apoio);font-weight:900"><span style="color:${cor};line-height:0">${ix(i, '1.35em')}</span><span class="mu">${r}</span><b style="font-size:calc(var(--fx-texto)*1.08)">${v}</b></span>`
/** Um botão só para os sons das teclas e dos toques. */
export const sons = (on = 1, st = '') => `<button type="button" class="qd" aria-label="${on ? 'Desligar os sons' : 'Ligar os sons'}" aria-pressed="${!!on}" style="${st}">${ix(on ? 'music' : 'volume-x')}</button>`
export const cartao = (x, st = '') => `<div class="carta" style="min-width:0;padding:calc(var(--fx-vao)*.6);${st}">${x}</div>`
export const linhaV = (r, v, o = {}) => `<div style="display:flex;align-items:baseline;gap:.8em;padding:.34em 0;${o.pri ? '' : 'border-top:2px solid var(--sz-ground-alt);'}"><span style="color:var(--sz-ink-muted);font-weight:800">${r}</span><b style="margin-left:auto;white-space:nowrap;${o.g ? 'font-size:calc(var(--fx-texto)*1.3);' : ''}color:${o.c ?? 'inherit'}">${v}</b></div>`
export const VERDE = '#0b7a54', AMBAR = '#a34700'
export const svgem = (h, st) => h.replace(/<svg /, `<svg style="${st}" `)
/** A mão do app, com o dedo aceso. */
export const maoDe = (dir, dedo, larg) => `<span aria-hidden="true" style="display:block;width:${larg}px;flex:none;line-height:0">${ARTE[(dir ? 'dir' : 'esq') + dedo].replace(/style="transform:scaleX\(-1\)"/, '').replace('<svg ', `<svg style="display:block;width:100%;${dir ? 'transform:scaleX(-1)' : ''}" `)}</span>`
